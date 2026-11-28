# DSH 侧边栏 DeepSeek 登录态持久化补丁（可移植版）

## 这是什么

给 DeepSeek Harness 桌面版打一个小补丁，让侧边栏里的 DeepSeek 网页版登录态**跨重启保留**。不打补丁时，每次重启 DSH 都要重新登录——这是 DSH 的既有设计（侧边栏浏览器用内存分区），不是插件的问题。

## 重要前提（先看）

- **这是系统级修改**：会改 DSH 安装目录里的 `main.js`，并创建 Windows 计划任务。请自行评估风险。
- **版本敏感**：只在 DSH `0.2.2-rc.5` 上验证。其他版本可能因那一行代码不同而跳过（脚本很保守，不会乱改）。
- **会被更新覆盖**：DSH 更新会替换 `main.js`，所以装了计划任务——登录时和每 6 小时自动重新打补丁。
- **登录态落盘**：cookie 会写到磁盘，同一 Windows 账户下的其他程序理论上能读到。多用户共用电脑请谨慎。
- **不担保**：按现状提供，出问题请自行回滚。

## 目录内容

| 文件 | 作用 |
|---|---|
| `install.ps1` | 安装器：探测 DSH 路径、检查前置条件与权限、创建计划任务 |
| `uninstall.ps1` | 卸载器：删除任务，可选还原 `main.js` |
| `patch-sidebar-session.ps1` | 补丁本体：自动探测、幂等、只改那一行、改前备份、写日志 |
| `run-hidden.vbs` | 无窗口启动器：让计划任务不弹黑框 |
| `README.md` | 本文件 |
| `patch.log` | 运行日志（运行后生成） |
| `main.js.backup-*` | 每次打补丁前的备份（运行后生成） |

## 安装

1. 把整个文件夹复制到任意位置（可以放在 U 盘、任意目录）。
2. 在文件夹空白处按住 `Shift` + 右键 →「在此处打开 PowerShell 窗口」，然后执行：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

安装器会依次检查：PowerShell / VBS 是否可用 → 是否有管理员权限 → DSH 装在哪里 → 那行代码是否符合预期 → 是否有写权限 → 创建计划任务。

它**不会**立刻改 `main.js`；真正的补丁由计划任务在触发时执行。想立刻应用：

```powershell
schtasks /Run /TN "DSH-PersistSidebarSession"
```

然后**完全退出并重启 DSH**。第一次仍要登录 DeepSeek，之后登录态就会保留。

## 探测逻辑

`patch-sidebar-session.ps1` 和 `install.ps1` 都按以下顺序找 DSH，找到即止：

1. 注册表卸载项（`DisplayName` 含 "DeepSeek Harness"，读 `InstallLocation`）
2. 正在运行的 DeepSeek Harness 进程路径（向上找 `resources\app\lib\main.js`）
3. 常见安装目录（`%LOCALAPPDATA%\Programs\DeepSeek Harness`、`%PROGRAMFILES%\DeepSeek Harness` 等）
4. 环境变量 `DSH_INSTALL_DIR`（可手动指定）

如果都找不到，补丁会跳过并在 `patch.log` 里写明原因，不会乱改任何文件。

## 它到底改了什么

`main.js` 里唯一一行：

```js
// 原版（内存分区，重启即丢登录态）
partition = `dsh-sidebar-browser-${randomUUID()}`;

// 改后（磁盘分区，按 workspace 哈希隔离）
partition = `persist:dsh-sidebar-browser-${createHash("sha256").update(workspace).digest("hex").slice(0, 32)}`;
```

脚本仅在找到**恰好一处**原版行时才替换；已打补丁则跳过；行数不符则跳过。每次真正改动前都会备份。

## 验证是否生效

```powershell
# 看补丁日志
Get-Content .\patch.log -Tail 10

# 看计划任务
schtasks /Query /TN "DSH-PersistSidebarSession" /FO LIST /V
```

日志里出现 `PATCHED <路径>` 表示打补丁成功；`OK already patched` 表示无需操作；`SKIP ...` 表示因某原因跳过（原因写在日志里）。

## 卸载与回滚

```powershell
# 只删计划任务，保留 main.js 的补丁
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1

# 删任务 + 用最新备份还原 main.js（然后重启 DSH）
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1 -Restore
```

注意顺序：必须先删任务再还原，否则任务下次触发又会把补丁打回去。

## 换位置后怎么办

整个文件夹搬到新位置后，`patch-sidebar-session.ps1` 依然能自己找到 DSH（因为用自动探测），`run-hidden.vbs` 也能找到同目录的 `.ps1`（用相对路径）。但**计划任务里记的是 VBS 的绝对路径**，所以搬动后要重新运行一次 `install.ps1 -Force` 更新任务路径。

## 常见问题

**Q：开机还是闪黑框？**
A：任务调用的是 `wscript.exe`（GUI 进程，无控制台），VBS 再用隐藏方式启动 PowerShell，理论上没有黑框。如果还有，日志时间戳能帮你确认是不是这个任务——日志写在 `patch.log`，开机时间可用 `Get-CimInstance Win32_OperatingSystem | select LastBootUpTime` 查。

**Q：DSH 更新后又要登录了？**
A：任务每 6 小时和每次登录会重新打补丁。更新后到下次触发之间（最多 6 小时）可能需要重登一次。想缩短间隔，用 `install.ps1 -Force -RepeatHours 1` 重装。

**Q：日志里 `SKIP stock line not found`？**
A：说明这个 DSH 版本的 `main.js` 结构和验证过的版本不同。脚本不会猜着改。可以在确认版本差异后手动调整脚本里的 `$stockLine` 和 `$patchedLine`，或放弃使用本补丁。

**Q：需要管理员权限吗？**
A：改 DSH 安装目录通常需要。安装器会检查写权限并提示。以管理员身份运行 PowerShell 再执行 `install.ps1` 即可。
