# 发布指南 / Publishing guide

把这个仓库推到 GitHub 需要的东西已经全部就位。这份文档只讲**你这台机器上要执行的步骤**和**每步的验收标准**。

前提：本机已装 `git 2.56.0`，未配置 git 身份，无 `gh` CLI。以下命令在仓库根目录执行。

---

## 最快路径（1 条命令走完第 1–3 步）

已经 `git init` 过了。填好三个值，一条命令做完全部本地工作：

```sh
node scripts/init-repo.mjs <你的GitHub用户名> "你的显示名" "你的邮箱"
```

它会依次：替换占位符 → 写入**本仓库**的提交身份（不碰 `--global`）→ 暂存 → 首次提交。
重复执行安全：已提交时不会重复提交，也不会产生第二个提交。

之后直接跳到下面的 **第 4 步**（在 GitHub 建空仓库）。

**验收**：`git log --oneline` 恰好 1 条记录，`git status` 干净，`git config user.name` 有输出而 `git config --global user.name` 仍为空。

---

## 分步做法（想逐步确认就走这里）

### 1. 填掉占位符（1 条命令）

仓库里目前是 `YOUR-ACCOUNT` / `YOUR NAME`，避免我们误把别人的名字发出去。运行：

```sh
node scripts/personalize.mjs <你的GitHub用户名> "你的显示名"
```

它会改写 `package.json`、`README.md`、`README.zh.md`、`LICENSE`、`market-index.example.json`，并在结尾报告是否还有残留占位符（本文件 `PUBLISHING.md` 故意保留占位符作为说明，不在检查范围内）。重复运行结果不变。

**验收**：输出最后一行是 `ready: https://github.com/<你>/dsh-plugin-deepseek-sidechat`。

---

## 2. 配置 git 身份

只给这个仓库设置（推荐，不影响本机其他项目）：

```sh
git config user.name "你的显示名"
git config user.email "你的GitHub邮箱"
```

**验收**：`git config user.email` 有输出。

> 用 GitHub 的 noreply 邮箱可避免暴露真实邮箱：`<id>+<username>@users.noreply.github.com`，id 在 GitHub 设置里能看到。真实邮箱会**永久**留在公开的提交历史里。

---

## 3. 本地提交

仓库已经 `git init`（分支 `main`），**首次提交已完成**，作者是 `cute_orange <329477246+leeyl001221-blip@users.noreply.github.com>`。
若之后又改了文件，只需：

```sh
git add -A
git commit -m "描述你的改动"
```

**验收**：`git log --oneline` 有记录；`git status` 干净。

**不要**把 `node_modules/`、`*.tgz` 提交进去——`.gitignore` 已经挡住。`.gitattributes` 已把换行统一为 LF，Windows 上的 CRLF 警告不应再出现。

> 想改提交作者：`git config user.name "新名字"` 后 `git commit --amend --reset-author --no-edit`，再 `git reflog expire --expire=now --all && git gc --prune=now` 清掉旧对象。**推送前**做，推送后就需要重写历史了。

---

## 4. 在 GitHub 建空仓库

网页操作：<https://github.com/new>

- Repository name：`dsh-plugin-deepseek-sidechat`
- **Public**（别人才能装）
- **不要**勾选 Add README / .gitignore / license——本地已经有了，勾了会冲突

**验收**：仓库页显示空仓库的推送指引。

---

## 5. 推送

```sh
git remote add origin https://github.com/<你>/dsh-plugin-deepseek-sidechat.git
git push -u origin main
```

**验收**：GitHub 页面上 12 个文件都在，README 正常渲染，预览图能显示出来（`docs/preview.svg`）。

> 如果推送要求凭据：用 Personal Access Token 当密码（Settings → Developer settings → Tokens），或者提前装 GitHub CLI 后 `gh auth login`。

---

## 6. 确认 CI 通过

推送后自动触发 `.github/workflows/test.yml`。

**验收**：仓库页 **Actions** 标签里 `test` 是 ✅。它跑的是行为测试、bundle 测试、语法检查、JSON 解析和打包清单校验。

---

## 7. 打 tag 发布版本（可选但推荐）

```sh
git tag -a v1.1.0 -m "v1.1.0"
git push origin v1.1.0
```

**验收**：仓库页 **Releases** 里出现这个 tag，可以基于它写 Release notes。

---

## 8. 让别人安装

三种方式，任选：

| 方式 | 做法 |
|---|---|
| 仓库 URL | DSH 里 **插件 → 添加插件**，填 `https://github.com/<你>/dsh-plugin-deepseek-sidechat` |
| 工具 | `plugin_manager install_bundle https://github.com/<你>/dsh-plugin-deepseek-sidechat` |
| 本地目录 | 克隆后 **插件 → 添加插件** 选目录（链接式安装，改完代码切换开关即生效） |

**验收**：安装结果出现 `application: applied`，且插件行 `fiberPhase` 为 `active`。别人的机器上选中文本应出现两个按钮。

---

## 9. 发布到 npm（可选）

我查过了，`dsh-plugin-deepseek-sidechat` 这个名字在 npm 上**未被占用**。发布后别人可以直接用包名安装。

```sh
npm login
npm publish --access public
```

**验收**：`npm view dsh-plugin-deepseek-sidechat version` 返回 `1.1.0`。

> `private` 字段已经从 package.json 去掉了——它的作用正是阻止发布。`files` 白名单确保只发 12 个文件，测试和脚本不会被发出去。

---

## 10. 进插件市场（可选）

`market-index.example.json` 是索引格式 1，我已用 DSH 自带的校验器验证通过。它指向你自己托管的 JSON 文件——插件市场里可以手动添加索引地址。

需要改的只有两处：`commit` 换成真实的 40 位提交 SHA（`git rev-parse HEAD`），`publishTimestamp` 换成 Unix 秒（`git log -1 --format=%ct`）。

**验收**：用校验器确认无报错：见下方「自检命令」。

---

## 自检命令

```sh
node scripts/personalize.mjs <user> "name"   # 占位符
npm test                                      # 行为测试 + bundle 测试
npm run pack:check                            # 打包清单
git log --oneline                             # 提交存在
```

市场索引校验（用 DSH 自带校验器，把 `<DSH>` 换成本机安装路径）：

```sh
node -e "
const m = await import('<DSH>/node_modules/@deepseek-ai/dsh-plugin-market-index/lib/index.js')
const v = JSON.parse(require('node:fs').readFileSync('market-index.example.json','utf8'))
m.parseMarketIndex(v, 'https://example.com/index.json')
console.log('INDEX VALID')
" --input-type=module
```

---

## 发布前必须知道的三个限制

这三个不是发布流程问题，但**需要写进 Release notes**，否则第一个使用者会遇到：

1. **浏览器版（`dsh web`）看不到 DeepSeek 页面**。`chat.deepseek.com` 发 `frame-ancestors 'none'`，任何浏览器都不允许内嵌。只有桌面版能完整用。面板里已有提示 + 「在浏览器打开」。
2. **自动发送只对 800 字以内生效**。这是 DeepSeek 网页版自己的规则，超长只预填不发送，并会提示。
3. **与 DSH 版本耦合**。依赖四个宿主契约（keyed slot 优先级、`openTab` 页面类型、`sidebar.right.pane.tab` seat、`dshDesktop.browser` protocol 1），在 `0.2.2-rc.5` 上验证。没声明 `engines.dsh`，所以安装不会被挡；旧版 DSH 上会在运行时失效。

---

## 仓库结构

```
.
├── package.json              # dsh.bundle.patch + dsh.client 声明，MIT，无运行时依赖
├── cordis.patch.yml          # 插入 deepseek-sidechat 行
├── index.js                  # Host 半部，空实现（功能全在浏览器端）
├── client.js                 # 全部实现，43 KB
├── locale/{en,zh}.json       # 插件显示名/描述/详情页路径
├── docs/                     # 详情页：单图 + preview.svg + 中英两份
├── icon.svg                  # 插件管理器的图标
├── test/                     # 两套测试，共 50 项断言
├── scripts/personalize.mjs   # 占位符一键替换
├── .github/workflows/test.yml# CI
├── market-index.example.json # 插件市场索引（格式 1，已校验）
├── LICENSE                   # MIT
├── README.md                 # 面向使用者的说明（英文，含免责说明）
├── README.zh.md              # 面向使用者的说明（中文，含免责说明）
└── PUBLISHING.md             # 本文档
```

---

## 生成的文件会在哪里

| 文件 | 作用 |
|---|---|
| `README.md` | 仓库首页（英文），也是 `meta.detail` 缺失时的详情页回退；含 Disclaimer |
| `README.zh.md` | 中文版说明，含「免责说明」；顶部与英文版互相链接 |
| `LICENSE` | MIT，与 DSH 生态一致 |
| `.gitignore` | 挡 `node_modules`、`*.tgz`、锁文件 |
| `test/*.cjs` | 从 `client.js` 里提取真实函数来测，不会与实现脱节 |
| `.github/workflows/test.yml` | 每次推送/PR 跑测试 + 打包清单校验（含两份 README） |
| `scripts/personalize.mjs` | 替换占位符，幂等；覆盖两份 README，残缺会报错退出 |
| `market-index.example.json` | 市场索引，官方校验器已通过 |

> `README.zh.md` 和 `LICENSE` 都在 `files` 白名单里，会随 npm 包一起发布（共 13 个文件）。
