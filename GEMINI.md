# Mimir 2FA Project Guidelines & Rules

## 1. Release & Version Management (打包与版本发布规则)
**每次重新打包、编译发布必须自动递增版本号 (Version Code 与 Version Name)，严禁使用未更新的版本号进行重复打包发布。**

### 必须全局原子同步的 4 个版本文件：
1. `android/app/build.gradle` (`versionCode`, `versionName`)
2. `app.json` (`expo.version`, `expo.android.versionCode`)
3. `package.json` (`version`)
4. `src/utils/updateChecker.ts` (`APP_VERSION_CODE`, `APP_VERSION_NAME`)

### 构建与发布规范：
- 打包必须生成生产 Release APK (`assembleRelease`)，严禁发布 Debug 包。
- 自动上传并发布到 Yggdrasil 平台并验证更新接口。
- 自动化发布命令：`python3 scripts/publish-to-yggdrasil.py`（默认自动 bump 版本）。

## 2. Code Quality & UX Standards (代码与交互标准)
- 移动端与桌面端必须做好响应式适配。
- 按钮在异步请求处理中必须展示 Loading 状态且禁用重复点击。
- 弹窗与下载进度必须支持随时取消与中断。
