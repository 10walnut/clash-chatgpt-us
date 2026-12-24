# Clash AI 美国分流与地区线路

ChatGPT、Claude Code、Grok 和 Gemini 共用美国策略组。日本、韩国、新加坡和台湾各有独立的手动选线组，可用于原订阅主代理组负责的网站。

仓库包含两种客户端适配：

- Clash for Windows 使用 [YAML 预处理](clash-for-windows/chatgpt-us-parser.yaml)。
- ClashMi 使用 [JavaScript 覆写](clashmi/chatgpt-us-override.js)。

## 功能

- `🤖 ChatGPT-US` 沿用原有组名，供四项 AI 服务共用。可选美国自动测速或单条美国线路。
- `🇯🇵 日本线路 [JP]`、`🇰🇷 韩国线路 [KR]`、`🇸🇬 新加坡线路 [SG]` 和 `🇹🇼 台湾线路 [TW]` 各显示对应地区的节点。
- 可用地区组会追加到已有选项的“节点选择”“选择线路”等主选择组，保留原有默认线路。
- AI 域名规则追加在规则列表顶部，原订阅的规则内容和相对顺序完整保留，包括广告拦截、国内直连和兜底规则。命中新规则的域名优先使用美国组。没有匹配的美国节点时，这些域名命中 `REJECT`。
- 如果订阅已经有同名策略组，新组会带编号，原组继续服务于原有规则。

## 域名覆盖

- ChatGPT 网页、OpenAI API、登录与文件相关域名。
- Claude 网页、Claude Code 默认 API、账号登录、原生安装更新与附件域名。[Claude Code 网络要求](https://code.claude.com/docs/en/network-config#network-access-requirements)
- Grok 独立网站、xAI API 与资源域名。X 站内的 `x.com/i/grok` 共用 X 的域名，继续按原订阅规则分流。[Grok 官网](https://grok.com/)、[xAI API 状态页](https://status.x.ai/grok-com)
- Gemini 网页、Google AI Studio 和 Gemini API。Google 搜索、通用登录和其他共享域名沿用原订阅规则。[Gemini 网页版](https://support.google.com/gemini/answer/13275745)、[Gemini API 文档](https://ai.google.dev/api)

Cloudflare 验证码、hCaptcha、Stripe 等共用域名也按原订阅规则分流。若原订阅拦截了这些域名，相关登录或支付环节仍受原规则影响。

## 节点识别

脚本从订阅的 `proxies:` 读取节点名称，识别地区旗帜、常见中文或英文名称以及 `US`、`JP`、`KR`、`SG`、`TW` 等地区缩写。例如 `美国04-直连`、`JP01`、`Seoul 02`、`狮城-01`。同时命中多个地区的节点会跳过，缺少节点的地区组会省略。实际出口 IP 取决于订阅服务提供的节点。

## Clash for Windows

1. 打开 `Settings → Profiles → Parsers → Edit`。
2. 复制 `clash-for-windows/chatgpt-us-parser.yaml` 的全部内容并保存。
3. 回到 `Profiles`，更新一次订阅。
4. 保持 `Rule / 规则` 模式。
5. 在 `🤖 ChatGPT-US` 中选择 `🇺🇸 美国自动选择`。

文件默认使用：

```yaml
reg: ^.*$
```

这会处理所有订阅。如果只想处理一个订阅，把 `reg` 换成对应订阅 URL，例如：

```yaml
url: https://example.com/subscription
```

### 为其他网站选线路

在原有“节点选择 / 选择线路”里选一个地区组，然后在该地区组内选具体节点。只有原本走主代理组的网站会跟随这次切换。四项 AI 服务继续使用 `🤖 ChatGPT-US`。

## ClashMi

建议使用支持 JavaScript 覆写的较新版本。

1. 打开 `核心设置 → 覆写`。
2. 点击右上角 `+`。
3. 导入 `clashmi/chatgpt-us-override.js`，类型选择 `JS`；也可以复制文件全文，新建 JS 覆写后粘贴。
4. 名称可设为 `ChatGPT-US`。
5. 如果界面显示“追加-覆写 / 内置-覆写”，选择 `内置-覆写`。
6. 回到“配置”，点击机场订阅右侧三个点，选择“编辑配置”。
7. 在“核心覆写”中选择刚添加的 `ChatGPT-US` 并保存。
8. 更新订阅，断开后重新连接。
9. 保持“规则”模式，在 `🤖 ChatGPT-US` 中选择 `🇺🇸 美国自动选择`。

Clash for Windows 的 `parsers:` 文件不能直接用于 ClashMi；ClashMi 必须使用本仓库中的 JS 覆写文件。

## 更新订阅

已经安装旧版时，先用仓库里的新版文件替换客户端保存的预处理或覆写，再更新订阅。此后每次更新订阅，客户端都会重新读取最新节点、按地区分组并应用 AI 规则。

## 注意事项

- 必须使用“规则”模式；全局或直连模式不会按这些域名规则分流。
- 当前实现读取 `proxies:`。仅使用 `proxy-providers:` 的配置若没有内联节点，AI 域名会命中 `REJECT`。
- Claude Code 命令行流量必须经过 Clash 才能命中规则。可使用 TUN，或在启动 Claude Code 前将终端的 `HTTPS_PROXY` 指向 Clash 的本地 HTTP 或 Mixed 端口。[Claude Code 代理设置](https://code.claude.com/docs/en/network-config#proxy-configuration)
- ChatGPT 语音可能使用直接 IP/UDP 流量，本仓库主要覆盖网页、登录、API、文件上传和相关静态资源。
- 自动测速检查测速网址的连通性。某项服务无法访问时，可在 `🤖 ChatGPT-US` 中手动尝试另一条美国节点。
- 请勿把含有订阅地址、节点密码或私人服务器信息的完整配置提交到公开仓库。

## 验证

打开相关网页或发起一次 Claude Code 请求，在客户端“连接”页面查看 `chatgpt.com`、`api.anthropic.com`、`grok.com` 或 `gemini.google.com` 的策略链。使用美国自动选择时，策略链如下。

```text
🤖 ChatGPT-US → 🇺🇸 美国自动选择 → 某个美国节点
```

## 免责声明

本项目仅修改本地代理客户端的分流策略，不提供代理节点或订阅服务。请遵守所在地法律法规及所使用服务的条款。
