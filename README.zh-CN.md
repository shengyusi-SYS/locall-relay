# Locall 中继

[English](README.md)

在一个 Cloudflare Worker 上部署 WebSocket 中继和签名 Pkarr 发现服务。多台设备共用一次部署。**混合增强**保留公共 iroh 服务并增加自建路径，**完全私有**只使用你配置的服务。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/shengyusi-SYS/locall-relay)

## 部署

1. 在 Locall 打开 **设置 → 网络 → Cloudflare 中继**，勾选需要接入的已配对设备，复制白名单。本机已自动包含。也可以在各设备的 **设置 → 高级设置** 复制完整设备 ID，或从 `locall --json status` 读取 `node.device_id`。
2. 点击 **Deploy to Cloudflare**，登录并连接 Git 账号，选择新的 Worker 名称。如果仓库名已被占用，请换一个名称。
3. 把名单粘贴到 **`RELAY_ALLOWLIST` 密钥**。每个 ID 为 64 位小写十六进制，多个 ID 用英文逗号分隔，连接双方都要加入。请勿填写私钥、邀请码或管理令牌。确认部署后，[Cloudflare 会自动创建 Durable Objects](https://developers.cloudflare.com/workers/platform/deploy-buttons/)。
4. 在各设备的 **Cloudflare 中继** 中粘贴同一个 `https://…workers.dev` 地址，点击 **填入网络设置**，再保存。如果手动配置，中继地址填 Worker 根地址，发现地址在末尾加 `/pkarr`。

## 增删设备

在 Worker 的 **设置 → 变量和密钥** 中将 `RELAY_ALLOWLIST` 更新为完整的新名单，类型选 **密钥**。不要把设备 ID 写进 Git 仓库。名单为空、格式错误或同时配置了 `RELAY_AUTH_TOKENS` 时，中继和发现服务返回 HTTP 503。留空不会开放公共中继。

白名单只控制谁能连接中继和发布自己签名的发现记录。知道设备 ID 的人可以读取该设备的记录，其中可能包含网络地址。超过 15 分钟的记录不再返回。混合增强仍会使用公共 iroh 服务。更改白名单不会改变设备配对或服务授权。

## 可选的命令行配置

打开 Worker 根地址可以查看不含设备 ID 的配置。从自己的 Worker 下载 `/network.json`，核对后在各设备上执行以下命令。

```sh
locall settings set --file network.json
locall forwarding restart
```

该配置选用 `hybrid`，会替换中继与发现列表。完全私有部署请将 `infrastructure_mode` 改为 `private`，并检查已有的探测和代理设置。重启转发会中断正在使用的连接。

Worker 处理 HTTPS 和 WebSocket，不提供 UDP、STUN 或 QAD。中继连接可能让 Durable Objects 持续活跃，请在部署前查看 [Cloudflare 用量与计费说明](https://developers.cloudflare.com/durable-objects/platform/pricing/)。

## 本地开发与许可

使用 Node.js 26，运行 `npm ci`。按照 `.dev.vars.example` 的格式把本地白名单写入 Git 忽略的 `.dev.vars`。可以用 `npx wrangler dev --local` 本地调试，或用 `npx wrangler deploy --dry-run` 试打包。

[MIT](LICENSE)。WebSocket v2 中继来自 [thibmeu/iroh-relay](https://github.com/thibmeu/iroh-relay/tree/e4ae5e561b49d5fa461e766e984025968be8f5a5)，使用其 [MIT 许可证](NOTICE.txt)，也可以访问 `/license` 查看。
