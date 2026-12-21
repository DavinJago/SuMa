# EcoWaste: setup guide (from zero to WhatsApp notifications)

Work through the parts in order. **Part A** gets the website running with no WhatsApp at all, so you can check everything works before adding the next piece.

> **Golden rule:** tokens and secrets go only in your local `.env` file. Never paste them into chats, screenshots, GitHub, or messages. `.env` is already in `.gitignore`.

---

## Part A: run the website on your computer

**A1. Install Node.js 20 or newer** (LTS) from nodejs.org. Check in a terminal: `node -v`.

**A2. Get a MySQL database.** Pick one:

- *Docker:*
  ```
  docker run --name bank-sampah-db -e MYSQL_ROOT_PASSWORD=rahasia123 -e MYSQL_DATABASE=bank_sampah -p 3306:3306 -d mysql:8
  ```
  Your `DATABASE_URL` is then `mysql://root:rahasia123@localhost:3306/bank_sampah`.
- *XAMPP:* start **MySQL** in the XAMPP panel, open phpMyAdmin, create a database named `bank_sampah`. `DATABASE_URL` is `mysql://root:@localhost:3306/bank_sampah` (empty password by default).

If XAMPP and Docker both want port 3306, map Docker to another port (`-p 3307:3306`) and use 3307 in the URL.

**A3. Install the project.** Unzip it, open a terminal inside the folder, then:
```
npm install
```
(It also runs `prisma generate`, so it needs internet.)

**A4. Create your `.env` file.**
- Windows: `copy .env.example .env`   Mac/Linux: `cp .env.example .env`
- Open `.env` and fill in:
  - `DATABASE_URL` from step A2
  - `AUTH_SECRET`: generate one with
    `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and paste the output
  - `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 8 characters): this is your login

**A5. Create the tables and the first data:**
```
npm run db:push
npm run db:seed
```
`db:seed` creates your admin account and the 13 waste types from the price list in `CLAUDE.md`.

**A6. Start it:**
```
npm run dev
```
Open http://localhost:3000 and log in. Try: **Nasabah** → add a member (use your own WhatsApp number, you will need it in Part B) → **Transaksi** → record a deposit → check **Ringkasan** and **Laporan** → download the Excel file.

> If you ever run `npm run build` + `npm start` (or deploy), also set `AUTH_TRUST_HOST="true"` in `.env`, otherwise login fails with an `UntrustedHost` error.

---

## Part B: connect the WhatsApp Cloud API

### How it works
- When you record a deposit or withdrawal, the site calls Meta's **Cloud API** to message the member.
- Meta later calls your site's **webhook** to report `sent`, `delivered`, `read` or `failed`. That is what fills the WhatsApp column on the Transaksi page.
- Two message kinds exist. **Template** messages can be sent any time but must be approved by Meta. Plain **text** messages only work within 24 hours after the person last wrote to you. Members will not message you first, so real use needs an approved template (step B6). For the first tests, plain text is fine.
- Meta charges per delivered message, with rates by country and message category. The rules changed in 2025–2026, so check Meta's current pricing page before going live. The test number needs no payment method.

### B1. Prerequisites
A Facebook account (or managed Meta account), a registered Meta developer account (developers.facebook.com → register), and a phone with WhatsApp to receive test messages.

### B2. Create the Meta app
1. Open the **Meta App Dashboard** (developers.facebook.com/apps) → **Create App**.
2. Enter an app name and your email.
3. Choose the use case **Connect with customers through WhatsApp** → Next.
4. Select an existing business portfolio or create a new one → Next → **Create app**.

### B3. Send your first test message
1. On the Quickstart page click **Start using the API** (you land on **API Setup**).
2. Connect the app to a **Messaging account** (also called a WhatsApp Business Account). If you created a new business portfolio, one may already exist. A **test phone number** is created for you automatically.
3. Write down two values from this page: the **Phone number ID** and the Messaging account ID. The Phone number ID goes into `.env` as `WHATSAPP_PHONE_NUMBER_ID`. It is *not* the phone number itself.
4. Click **Generate access token**. This is a **temporary** token, good for the first tests only.
5. In **To**, add your own WhatsApp number as a recipient and confirm it with the code you receive. The test number allows **up to 5 recipients**, and added numbers cannot be removed.
6. Click **Send message**. You should receive a `hello_world` message on your phone.
7. **Reply to that message from your phone.** This opens a 24-hour window in which plain text messages are allowed.

### B4. Connect the token to the website
1. In `.env` set `WHATSAPP_ACCESS_TOKEN` (the temporary token) and `WHATSAPP_PHONE_NUMBER_ID`. Leave `WHATSAPP_TEMPLATE_NAME` empty.
2. **Restart** the site (Ctrl+C, then `npm run dev`). `.env` is only read on start.
3. Open **Pengaturan**. The first two rows should say *Terisi* and the top bar *WhatsApp terhubung*.
4. In **Kirim Pesan Tes** enter your number (e.g. `081234567890`) and send. A message should arrive on your phone.
5. Record a deposit for the member that has your number. You get the notification, and the **WhatsApp** column in Transaksi shows *Diproses*. Status updates come in B7.

### B5. Get a permanent token
The temporary token expires after about a day. Create one that does not:
1. Meta **Business Settings** → **Users** → **System users** → **Add**. Give it a name (e.g. `bank-sampah-api`) and an admin role.
2. Select the new system user → **Assign assets**.
3. Under **Apps**, select your app and enable **Manage app** (full control). Under **WhatsApp accounts**, select your account and enable **Manage WhatsApp Business accounts** (full control). Click **Assign assets**.
4. Click **Generate token**, pick your app, choose the longest/never-expiring option if offered, and tick the permissions `whatsapp_business_management` and `whatsapp_business_messaging`.
5. Copy the token into `.env` as `WHATSAPP_ACCESS_TOKEN` (replace the temporary one) and restart.

### B6. Create the message template (needed for real use)
1. In **WhatsApp Manager** open **Message templates** → **Create template**.
2. Category **Utility** (keep the wording purely transactional, otherwise Meta may reclassify it as Marketing). Name: `notifikasi_transaksi`. Language: **Indonesian**.
3. Body (exactly three variables, in this order):
   ```
   Halo {{1}}, transaksi bank sampah Anda tercatat: {{2}}. Saldo Anda sekarang {{3}}. Terima kasih.
   ```
4. When Meta asks for sample values: `Sarah`, `Setor Botol 2,5 kg (Rp 6.250)`, `Rp 450.000`.
5. Submit and wait for status **Approved/Active** (anywhere from minutes to a day).
6. In `.env` set `WHATSAPP_TEMPLATE_NAME="notifikasi_transaksi"` and `WHATSAPP_TEMPLATE_LANGUAGE="id"`, then restart.

From now on every notification is sent as this template, so it works even if the member never wrote to you. If you change the number of variables, update `params` in `src/services/transactions.js` to match.

### B7. Webhook: delivery status updates
Meta must reach your site over **public HTTPS**, so on your own computer you need a tunnel.
1. Start the site (`npm run dev`). In a second terminal start a tunnel:
   - ngrok: `ngrok http 3000`, or
   - Cloudflare: `cloudflared tunnel --url http://localhost:3000`

   Copy the `https://…` address it prints. (Free tunnel addresses change each restart. After deploying in Part C you will have a permanent one.)
2. In `.env` set:
   - `WHATSAPP_VERIFY_TOKEN`: any random text you invent (e.g. `ecowaste-verify-83hd72`)
   - `WHATSAPP_APP_SECRET`: Meta App Dashboard → **App settings → Basic → App secret → Show**
   - `APP_URL`: your tunnel address (only used for display on Pengaturan)

   Restart the site.
3. In the App Dashboard go to **WhatsApp → Configuration → Webhook → Edit**:
   - **Callback URL:** `https://YOUR-TUNNEL-ADDRESS/api/whatsapp/webhook`
   - **Verify token:** exactly the text from `WHATSAPP_VERIFY_TOKEN`
   - Click **Verify and save**.
4. In the webhook fields list, **subscribe to `messages`**. Status updates arrive through this field.
5. Test: record another deposit for yourself, open the message on your phone, and refresh Transaksi. The status moves *Diproses → Terkirim → Sampai → Dibaca*. Failed messages show *Gagal*, and Pengaturan lists the reason.

The site checks the `X-Hub-Signature-256` header on every webhook call using your App Secret, so strangers cannot fake status updates.

### B8. Using your own number later (pointers, check Meta's docs for current rules)
- In API Setup / WhatsApp Manager add a business phone number you own and verify it with the code. A number already used in the normal WhatsApp app must be removed from it first, unless you use Meta's option for connecting an existing WhatsApp Business app number.
- Add a payment method in WhatsApp Manager, since sending to real numbers is billed.
- Set `WHATSAPP_PHONE_NUMBER_ID` to the new number's ID and restart. The system user token and the template stay the same.

---

## Part C: put it online

1. Get a hosted MySQL database that gives you a connection URL, or use a VPS with MySQL.
2. Put the project on GitHub (`.env` is ignored automatically) and import it into a Next.js host such as Vercel.
3. Add the same environment variables as your `.env` in the host's settings. Use the **hosted** `DATABASE_URL`, a **new** `AUTH_SECRET`, `AUTH_TRUST_HOST="true"`, and `APP_URL` set to your real address. Do not set `ADMIN_*` there.
4. Create the tables in the hosted database from your computer: temporarily put the hosted `DATABASE_URL` in your local `.env`, run `npm run db:push` and `npm run db:seed`, then put your local URL back.
5. Deploy, log in, then change the webhook **Callback URL** in Meta to `https://YOUR-DOMAIN/api/whatsapp/webhook` and click Verify and save again. You can stop the tunnel.

---

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| Login page error `UntrustedHost` in the terminal | Add `AUTH_TRUST_HOST="true"` to `.env`, restart. |
| `Can't reach database server` | MySQL is not running, or `DATABASE_URL` is wrong (user, password, port, database name). |
| Test message: *Recipient phone number not in allowed list* (131030) | Test number only: add the recipient in API Setup and confirm the code. |
| *Re-engagement message* (131047) | Plain text outside the 24-hour window. Reply to a message from your phone first, or finish step B6. |
| Template does not exist (132001) | `WHATSAPP_TEMPLATE_NAME` or language is wrong, or the template is not approved yet. |
| Template parameters error (132000 / 132018) | Template must have exactly 3 variables; variable text cannot contain line breaks. |
| *Session has expired* / error 190 | Temporary token expired. Do step B5. |
| Meta says webhook verification failed | Site and tunnel running? Verify token identical in `.env` and Meta? Site restarted after editing `.env`? URL ends with `/api/whatsapp/webhook`? |
| Status stays *Diproses* | Webhook not verified, field `messages` not subscribed, wrong `WHATSAPP_APP_SECRET`, or the tunnel address changed. |

---

## Where things live
- `src/app/<page>`: pages (`dashboard`, `transaksi`, `nasabah`, `jenis-sampah`, `laporan`, `pengaturan`, `login`) and their server actions
- `src/app/api/whatsapp/webhook/route.js`: the webhook
- `src/lib/whatsapp.js`: sending messages and checking webhook signatures
- `src/services/`: deposit/withdrawal logic and WhatsApp notification, dashboard and report queries
- `prisma/schema.prisma`: database tables; `prisma/seed.js`: admin account and price list
- Brand name "EcoWaste": `src/components/layout/ShellFrame.js` and `src/app/login/page.js`

Notes: gallons are counted per piece (`bj`), so they are not included in "kg" totals. The price list spells two names as "Aluminium" and "Galon Le Minerale"; rename them any time in the **Jenis Sampah** menu.
