# Pixel Art Quiz Game 👾

這是一套基於 React + Vite 開發的像素風格問答遊戲。遊戲前端串接 Google Apps Script (GAS) 作為輕量級的後端，負責從 Google Sheets 撈取題目、驗證答案並記錄玩家成績。

## 🚀 本地端安裝與啟動

1. **安裝依賴套件**:
   在專案根目錄下開啟終端機，執行：
   ```bash
   npm install
   ```
2. **啟動開發伺服器**:
   ```bash
   npm run dev
   ```
3. 開啟瀏覽器訪問控制台輸出的本地網址（預設為 `http://localhost:5173`）。

---

## 📊 Google Sheets (雲端資料庫) 設定

你需要建立一個 Google 試算表來當作題庫與成績記錄庫：

1. 到 Google Drive 建立一個新的 Google 試算表。
2. 建立兩個工作表 (Sheet)，並在下方標籤將它們分別命名為 **`題庫`** 和 **`紀錄`**。
3. **設定「題庫」工作表表頭**:
   在第一列 (A1~G1) 依序填入以下欄位名稱（也可以直接修改為下方中文，GAS 已經幫你設定好自動對應）：
   - `編號` (題目編號，如 1)
   - `題目` (題目內容)
   - `選項A` (選項 A)
   - `選項B` (選項 B)
   - `選項C` (選項 C)
   - `選項D` (選項 D)
   - `解答` (正確答案，填 A/B/C/D)
4. **設定「紀錄」工作表表頭**:
   這次我們改為「累積更新」的紀錄表，請在第一列 (A1~G1) **嚴格依序**填入下列表頭名稱：
   - `玩家ID` 
   - `闖關次數`
   - `總分`
   - `最高分`
   - `第一次通關分數`
   - `花了幾次通關`
   - `最近遊玩時間`

---

## 🛠️ Google Apps Script (API 後端) 設定

1. 在剛建立的 Google 試算表選單中點選 **擴充功能 (Extensions) > Apps Script**。
2. 在開啟的程式碼編輯器中，刪除原本的 `myFunction`，然後開啟本專案內的 `google-apps-script.js` 檔案，將裡面所有的程式碼複製並貼上到 GAS 編輯器中（這些程式碼負責實作 `doGet` 讀取題目與 `doPost` 寫入成績）。
3. **部署 (Deploy) 為網頁應用程式**:
   - 點擊右上角藍色按鈕 **「部署」 > 「新增部署作業」**。
   - 選擇類型：**網頁應用程式 (Web app)**。
   - 執行身分：選擇 **「我 (你自己的信箱)」**。
   - 誰可以存取：選擇 **「所有人 (Anyone)」**。
   - 點擊「部署」。首次部署會要求授權，請點擊「核准存取權」並完成 Google 帳號授權。
4. **複製網址**:
   部署完成後會得到一串 **網頁應用程式網址 (Web App URL)**，請把它複製下來。

---

## ⚙️ 環境變數設定

1. 在專案根目錄下找到（或建立） `.env` 檔案。
2. 填寫以下參數（將剛才複製的網址貼上）：
   ```env
   VITE_GOOGLE_APP_SCRIPT_URL=這裡貼上你剛剛複製的_GAS_網址
   VITE_PASS_THRESHOLD=3
   VITE_QUESTION_COUNT=5
   ```
   *說明：*
   - `VITE_PASS_THRESHOLD`: 通關所需最低分數
   - `VITE_QUESTION_COUNT`: 每次隨機抽取的題目數量

3. 重新啟動 Vite 伺服器 (`npm run dev`)，前端就會正式開始透過 GAS 與您的表單進行通訊！

---

## 🌐 自動部署至 GitHub Pages

我們已經為此專案建置好自動打包發布的 GitHub Action (`.github/workflows/deploy.yml`)。
當你每次把程式碼 `push` 更新到 `main` 或是 `master` 分支時，它就會自動幫你打包並發布到實體網頁。

**必備設定步驟：**

1. 確保你的專案已經上傳至個人的 GitHub Repository。
2. 進入你的 Github 專案網頁，點選 **Settings > Secrets and variables > Actions**。
3. 點擊綠色的 **New repository secret**，將 `.env` 中的三個環境變數依序建立。這樣 GitHub 在遠端打包時才拿得到私密網址：
   - Name: `VITE_GOOGLE_APP_SCRIPT_URL` | Secret: `貼上你的 GAS 應用程式網址`
   - Name: `VITE_PASS_THRESHOLD` | Secret: `6`
   - Name: `VITE_QUESTION_COUNT` | Secret: `10`
4. 前往 GitHub 專案的 **Settings > Pages**。
5. 在 `Build and deployment` 區塊，確認 **Source** 是 `Deploy from a branch`。
6. 設定 **Branch** 選擇 `gh-pages` 分支 (第一次 push 後 GitHub Action 會自動幫你建立並長出這個分支)，並點擊 **Save**。
7. 從此刻起，只要你把程式碼 Push 上去，等個大約 1~2 分鐘，你的 `https://<帳號>.github.io/<專案名>/` 就能自動載入最新版本的連線問答遊戲了！

