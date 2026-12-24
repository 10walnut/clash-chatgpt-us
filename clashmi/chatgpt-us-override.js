// ClashMi JS 覆写，适用于支持 JavaScript 覆写的版本。
// 导入后，将此覆写分配给要使用的订阅。

function main(config) {
  if (config && typeof config === 'object' && !Array.isArray(config)) applyRouting(config)
  return config
}

function applyRouting(config) {
  const AI_GROUP = '🤖 ChatGPT-US'
  const US_AUTO_GROUP = '🇺🇸 美国自动选择'
  const regions = [
    [US_AUTO_GROUP, /🇺🇸|美国|美國|(?:^|[^a-z0-9])(?:USA?|United\s*States)(?:[0-9]+)?(?=$|[^a-z0-9])/i],
    ['🇯🇵 日本线路 [JP]', /🇯🇵|日本|东京|東京|大阪|(?:^|[^a-z0-9])(?:JP|Japan|Tokyo|Osaka)(?:[0-9]+)?(?=$|[^a-z0-9])/i],
    ['🇰🇷 韩国线路 [KR]', /🇰🇷|韩国|韓國|首尔|首爾|(?:^|[^a-z0-9])(?:KR|South\s+Korea|Korea|Seoul)(?:[0-9]+)?(?=$|[^a-z0-9])/i],
    ['🇸🇬 新加坡线路 [SG]', /🇸🇬|新加坡|狮城|獅城|(?:^|[^a-z0-9])(?:SG|Singapore)(?:[0-9]+)?(?=$|[^a-z0-9])/i],
    ['🇹🇼 台湾线路 [TW]', /🇹🇼|台湾|臺灣|台灣|台北|臺北|(?:^|[^a-z0-9])(?:TW|Taiwan|Taipei)(?:[0-9]+)?(?=$|[^a-z0-9])/i]
  ]
  const reservedNames = new Set([AI_GROUP, ...regions.map(([name]) => name)])
  const nodesByRegion = new Map(regions.map(([name]) => [name, new Set()]))
  const proxies = Array.isArray(config.proxies) ? config.proxies : []
  for (const proxy of proxies) {
    const name = proxy && proxy.name
    if (typeof name !== 'string' || reservedNames.has(name)) continue
    const matches = regions.filter(([, pattern]) => pattern.test(name))
    if (matches.length === 1) nodesByRegion.get(matches[0][0]).add(name)
  }

  const usNodes = Array.from(nodesByRegion.get(US_AUTO_GROUP))
  const regionalGroups = regions.slice(1).map(([name]) => ({
    name,
    type: 'select',
    proxies: Array.from(nodesByRegion.get(name))
  })).filter(group => group.proxies.length > 0)

  const generatedGroups = []
  if (usNodes.length > 0) {
    generatedGroups.push({
      name: US_AUTO_GROUP,
      type: 'url-test',
      proxies: usNodes,
      url: 'https://www.gstatic.com/generate_204',
      interval: 300,
      tolerance: 80,
      lazy: true
    })
  }
  generatedGroups.push({
    name: AI_GROUP,
    type: 'select',
    proxies: usNodes.length > 0 ? [US_AUTO_GROUP, ...usNodes] : ['REJECT']
  }, ...regionalGroups)

  // 追加地区选项，保留订阅主组的默认线路。
  const options = regionalGroups.map(group => group.name)
  if (usNodes.length > 0) options.unshift(AI_GROUP)
  const originalGroups = Array.isArray(config['proxy-groups']) ? config['proxy-groups'] : []
  const mainSelectorPattern = /节点选择|选择线路|代理选择|代理节点|线路选择|手动选择|手动切换|節點選擇|選擇線路|代理選擇|代理節點|線路選擇|手動選擇|手動切換/i
  config['proxy-groups'] = generatedGroups.concat(
    originalGroups.filter(group => !group || !reservedNames.has(group.name)).map(group => {
      if (!group || group.type !== 'select' || !mainSelectorPattern.test(group.name)) return group
      if (!Array.isArray(group.proxies) || group.proxies.length === 0) return group
      const choices = group.proxies.filter(name => !reservedNames.has(name))
      return { ...group, proxies: choices.concat(options) }
    })
  )

  const suffixes = [
    // ChatGPT / OpenAI
    'chatgpt.com', 'openai.com', 'oaistatic.com', 'oaiusercontent.com', 'oaistatsig.com',
    'openaimerge.com', 'ct.sendgrid.net', 'intercom.io', 'intercomcdn.com',
    // Claude 网页、CLI、登录、更新与附件
    'claude.ai', 'claude.com', 'anthropic.com', 'claudeusercontent.com', 'hcaptcha.com',
    // Grok 独立站、API 和资源
    'grok.com', 'x.ai'
  ]
  const domains = [
    // ChatGPT 网页依赖
    'cdn.workos.com', 'forwarder.workos.com', 'images.workoscdn.com', 'setup.workos.com',
    'workos.imgix.net', 'challenges.cloudflare.com', 'humb.apple.com', 'js.stripe.com',
    'o207216.ingest.sentry.io', 'o33249.ingest.sentry.io', 'rum.browser-intake-datadoghq.com',
    // Gemini 网页、Google AI Studio 和 Gemini API
    'gemini.google.com', 'gemini.google', 'aistudio.google.com', 'ai.google.dev',
    'generativelanguage.googleapis.com',
    'alkalimakersuite-pa.clients6.google.com'
  ]
  const aiRules = suffixes.map(domain => 'DOMAIN-SUFFIX,' + domain + ',' + AI_GROUP)
    .concat(domains.map(domain => 'DOMAIN,' + domain + ',' + AI_GROUP))

  // 优先匹配 AI 域名，重复应用时仅移除此前生成的相同规则。
  const generatedRules = new Set(aiRules)
  const originalRules = Array.isArray(config.rules) ? config.rules : []
  config.rules = aiRules.concat(originalRules.filter(rule => !generatedRules.has(rule)))
  return usNodes.length
}
