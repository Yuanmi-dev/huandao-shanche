# 換道閃車

單手 H5 小遊戲：點畫面左半邊往左換一道、右半邊往右換一道，閃過車流、撿金幣，開到終點旗就過關。撞到車立刻可以「馬上再開」。

線上玩：https://yuanmi-dev.github.io/huandao-shanche/

## 玩法重點
- 8 關：新手車道、雙車並行、大卡車、四線道、打方向燈、晚高峰、快速道路、終點衝刺。
- 打方向燈的車一定先閃燈約 0.95 秒才切過來，不會無預警換道。
- 每一排車流都保證留有開得到的空隙（固定種子產生，可重現）。
- 判定框比畫出來的車身窄，擦邊不算撞。
- 星等依金幣數：拿到最多金幣的 80% 以上三星。

## 破完 8 關之後
- 8 關是教學／主線。第 8 關過關後解鎖兩個模式；在那之前，選單上兩個模式都顯示「破完 8 關解鎖」。第 8 關過關的結算畫面，主按鈕直接是「挑戰無限模式」。
- **無限模式**：4 線道，難度由距離連續上升（速度 11→18、空檔變短、每列封道 1→3、卡車與方向燈越來越多）。分數 = 公尺數 + 金幣 × 5，最佳分數存在 localStorage；失敗後「馬上再開」，沒有廣告。
- **每日挑戰**：用亞洲／台北日期當種子，當天所有人的路都一樣（3 或 4 線道由日期決定）。可以重來，選單與結算都會顯示今天日期與今日最佳；同時記錄連續玩了幾天（昨天有玩、今天接著玩才累計）。沒有伺服器、沒有帳號，全部存在本機。
- 兩種模式用同一套規範路線產生車流，每一列都保證有開得到的空隙（熟練 bot 開 3000 公尺不撞）。
- 舊存檔（`huandaoShanche.v1`）相容：只多加 `endless`、`daily` 欄位，關卡星等不動。
- 測試介面：`beatRun('endless'|'daily', {driver, seed, date, cap})`、`dailyHash(date)`、`setToday(date)`、`streakAfterPlay`；結果見 `screenshots/modes-test.json`。

## 架構
- 純 HTML + Canvas + JavaScript，無外部相依，`index.html` + `game.js`。
- 固定 60 Hz 更新，`pointerdown` 立即換道；切到背景自動暫停；音效用 Web Audio 合成。
- 進度存在 localStorage。

## 廣告
- `CFG.ADS_ENABLED = false`：預留廣告位但預設關閉。
- 即使開啟，也只會在「下一關」時出現；遊玩中、失敗後、重來時一律不出廣告。

## 驗證
- `window.__HUANDAO__` 提供自動測試介面（beatLevel / beatAll / startLevel）。
- 熟練機器人 8 關全三星；不操作、一直按住、亂按的機器人全部失敗。結果在 `screenshots/bot-results.json`。
- `screenshots/` 內的圖片都是無頭瀏覽器實際遊玩截圖（`promo.png` 只是在實機截圖外加標題）。

---
玩咖 WANT CAR｜聯絡：hanfourhuang@gmail.com
