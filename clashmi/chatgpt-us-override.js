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
  const nodesByRegion = new Map(regions.map(([name]) => [name, new Set()]))
  const proxies = Array.isArray(config.proxies) ? config.proxies : []
  const nodeNames = new Set()
  for (const proxy of proxies) {
    const name = proxy && proxy.name
    if (typeof name !== 'string') continue
    nodeNames.add(name)
    const matches = regions.filter(([, pattern]) => pattern.test(name))
    if (matches.length === 1) nodesByRegion.get(matches[0][0]).add(name)
  }

  const originalGroups = Array.isArray(config['proxy-groups']) ? config['proxy-groups'] : []
  const groupsByName = new Map(originalGroups.filter(Boolean).map(group => [group.name, group]))
  const addedGroups = []

  // 有同名节点或策略组时，为新增组加编号。
  function addGroup(group) {
    let name = group.name
    let number = 2
    while (nodeNames.has(name) || groupsByName.has(name)) {
      const existing = groupsByName.get(name)
      if (!nodeNames.has(name) && JSON.stringify(existing) === JSON.stringify({ ...group, name })) {
        return name
      }
      name = group.name + ' (' + number + ')'
      number += 1
    }
    const entry = { ...group, name }
    groupsByName.set(name, entry)
    addedGroups.push(entry)
    return name
  }

  const usNodes = Array.from(nodesByRegion.get(US_AUTO_GROUP))
  let aiChoices = ['REJECT']
  if (usNodes.length > 0) {
    const autoGroup = addGroup({
      name: US_AUTO_GROUP,
      type: 'url-test',
      proxies: usNodes,
      url: 'https://www.gstatic.com/generate_204',
      interval: 300,
      tolerance: 80,
      lazy: true
    })
    aiChoices = [autoGroup, ...usNodes]
  }
  const aiGroup = addGroup({ name: AI_GROUP, type: 'select', proxies: aiChoices })
  const options = usNodes.length > 0 ? [aiGroup] : []
  for (const [name] of regions.slice(1)) {
    const nodes = Array.from(nodesByRegion.get(name))
    if (nodes.length > 0) options.push(addGroup({ name, type: 'select', proxies: nodes }))
  }

  const mainSelectorPattern = /节点选择|选择线路|代理选择|代理节点|线路选择|手动选择|手动切换|節點選擇|選擇線路|代理選擇|代理節點|線路選擇|手動選擇|手動切換/i
  config['proxy-groups'] = originalGroups.map(group => {
    if (!group || group.type !== 'select' || !mainSelectorPattern.test(group.name)) return group
    if (!Array.isArray(group.proxies) || group.proxies.length === 0) return group
    const additions = options.filter(name => !group.proxies.includes(name))
    if (additions.length === 0) return group
    return { ...group, proxies: group.proxies.concat(additions) }
  }).concat(addedGroups)

  const suffixes = [
    // ChatGPT / OpenAI
    'chatgpt.com', 'openai.com', 'oaistatic.com', 'oaiusercontent.com', 'oaistatsig.com',
    // Claude 网页、CLI、登录、更新与附件
    'claude.ai', 'claude.com', 'anthropic.com', 'claudeusercontent.com',
    // Grok 独立站及 API
    'grok.com', 'api.x.ai'
  ]
  const domains = [
    'cdn.openaimerge.com',
    'accounts.x.ai', 'assets.x.ai', 'media.x.ai', 'console.x.ai',
    // Gemini 网页、Google AI Studio 和 Gemini API
    'gemini.google.com', 'gemini.google', 'aistudio.google.com', 'ai.google.dev',
    'generativelanguage.googleapis.com',
    'alkalimakersuite-pa.clients6.google.com'
  ]
  const aiRules = suffixes.map(domain => 'DOMAIN-SUFFIX,' + domain + ',' + aiGroup)
    .concat(domains.map(domain => 'DOMAIN,' + domain + ',' + aiGroup))

  // 把 AI 规则放在最前面，原始规则按原顺序完整保留。
  const originalRules = Array.isArray(config.rules) ? config.rules : []
  if (!aiRules.every((rule, index) => originalRules[index] === rule)) {
    config.rules = aiRules.concat(originalRules)
  }
  return usNodes.length
}
