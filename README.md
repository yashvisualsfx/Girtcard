# Christmas Cards: setup (about 15 minutes)

## 1. Telegram bot
1. In Telegram open **@BotFather**, send `/newbot`, follow the steps, copy the **bot token**.
2. Open your new bot and press **Start** (send any message).
3. Open **@userinfobot**, it replies with your numeric **chat ID**.

## 2. Page settings (already set)
`index.html` has `CONFIG` at the top of the script: `UPI_ID` and `PAYEE` are already filled in. Prices are `49` (download) and `29` (share). If you change them, also change `PRICE` in `api/submit.js`. The QR image on the payment window is your own QR.

## 3. Deploy on Vercel
1. Create a new Vercel project with this folder (drag and drop, or GitHub).
2. In the project go to **Storage**, add **Upstash Redis** (free plan) and connect it to the project. This adds the KV/Redis env variables automatically.
3. In **Settings > Environment Variables** add:
   - `TELEGRAM_BOT_TOKEN` = your bot token
   - `ADMIN_CHAT_ID` = your chat ID
   - `WEBHOOK_SECRET` = any long random string
4. **Redeploy** so the variables take effect.

## 4. Connect the bot to your site (once)
Open this in a browser (replace the three parts):

    https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://<your-domain>/api/webhook&secret_token=<WEBHOOK_SECRET>

You should see `"ok":true`.

## 5. Test
Make a card, tap Unlock, send a test payment screenshot. You get it in Telegram with Approve / Reject buttons. Tap Approve and the customer's page unlocks.

## Safety
- Never put the bot token in `index.html`. It lives only in Vercel env variables.
- Always check the money in your bank app before tapping Approve.
