# Putting the saree store live (about ₹500 to ₹600 a month)

Plan: **one small VPS in India** runs everything (Node API, the shop, the admin portal). **MongoDB Atlas free (M0)** holds the data,
**Cloudinary free** holds product photos, **Razorpay** takes payments. You back up the database yourself every night.

```
 customers ──► Caddy (https, free certificates) ──┬─► shop files          yourdomain.in
 you (admin) ─► Caddy                             ├─► admin files         admin.yourdomain.in
                                                  └─► /api/* ─► Node API (kept alive by PM2) ─► MongoDB Atlas M0 (cloud)
```

Prices change. Confirm them on each provider's site before paying. Rough monthly cost at the time of writing:
VPS about ₹480 (OVHcloud VPS, Mumbai, 4 GB RAM, about $5; 18% GST may be added) + domain about ₹40 to ₹125 + everything else free = **about ₹520 to ₹650**.
Razorpay charges per sale (check their current rate; about 2% plus GST when this was written), not monthly.

Every command below is run on the SERVER unless it says "on your PC". Replace `yourdomain.in` and `SERVER_IP` with your real values.

---
## 1. Accounts to create first
| What | For | Notes |
|---|---|---|
| Domain name | your web address | A `.in` is usually the cheapest. Check the RENEWAL price, not the first-year offer. |
| VPS | the server | Ubuntu 24.04. Choose a Mumbai/Bangalore/Chennai region. Pick 2 vCPU / 4 GB RAM (the build needs about 1 GB). |
| MongoDB Atlas | database | Free M0 cluster. |
| Cloudinary | product photos | Free plan. |
| Google AI Studio | chatbot key | Run `npm run check:gemini` to see which models your key can use. |
| Razorpay | payments | Start in TEST mode. |
| SMTP email (optional) | order emails, password reset | Any provider with SMTP (Brevo, Resend, Gmail app password...). Without it, emails are only logged and customers cannot reset passwords by email. |

## 2. MongoDB Atlas (free M0)
1. Create the free cluster (choose Mumbai if offered). Create a database user (letters and numbers only in the password).
2. **Network Access:** you need the server's IP first (step 3). Then add `SERVER_IP/32`. Remove any "allow from anywhere (0.0.0.0/0)" entry.
3. Get the connection string and add the database name: `mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/saree_store?retryWrites=true&w=majority`
4. **M0 limits:** 512 MB storage, shared hardware, no automatic backups (that is what step 9 fixes), no uptime guarantee.
   Text-only shop data is small; photos live on Cloudinary. Upgrade later if you grow (section 14).

## 3. Buy the server and point your domain
1. Create the VPS (Ubuntu 24.04), add your SSH public key if the provider asks. Note the **IP address**.
2. At your domain registrar, add three DNS **A records**, all pointing to the server IP: `@` (main), `www`, and `admin`.
3. Add the IP to Atlas Network Access (step 2.2).

## 4. Secure the server (first login)
```bash
ssh root@SERVER_IP                       # some providers use "ubuntu" instead of root
adduser deploy                           # pick a strong password
usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy      # lets your SSH key work for "deploy"
ufw allow OpenSSH && ufw allow 80,443/tcp && ufw --force enable   # firewall: only SSH, http, https
apt update && apt -y upgrade && apt -y install unattended-upgrades # automatic security updates
timedatectl set-timezone Asia/Kolkata
```
**On your PC**, open a NEW terminal and check `ssh deploy@SERVER_IP` works. Only then lock root out:
```bash
sudo nano /etc/ssh/sshd_config     # set:  PermitRootLogin no   and   PasswordAuthentication no
sudo systemctl restart ssh
```
(If you skip the test and make a mistake you can lock yourself out.)

## 5. Install the software (as `deploy`)
```bash
sudo apt install -y git rsync unzip curl gpg debian-keyring debian-archive-keyring apt-transport-https
# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
# Caddy (official packages)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```
**MongoDB Database Tools** (for backups): open https://www.mongodb.com/try/download/database-tools, choose Ubuntu 24.04 x86_64 and package `deb`,
copy the download link, then:
```bash
wget "PASTE_LINK_HERE" -O mdbtools.deb && sudo apt install -y ./mdbtools.deb && mongodump --version
```

## 6. Put the code on the server and configure it
On your PC: `scp saree-store.zip deploy@SERVER_IP:~`   (or use git). On the server:
```bash
unzip saree-store.zip && cd saree-store
cp server/.env.example server/.env && chmod 600 server/.env && nano server/.env
cp client/.env.production.example client/.env.production && nano client/.env.production   # set your admin address
cp admin/.env.production.example  admin/.env.production  && nano admin/.env.production    # set your shop address
```
Important values in `server/.env` for the live site:
```
NODE_ENV=production
HOST=127.0.0.1
CLIENT_URL=https://yourdomain.in
ADMIN_URL=https://admin.yourdomain.in
SITE_URL=https://yourdomain.in
MONGO_URI=...your Atlas string...
JWT_SECRET=...   PEPPER=...        # generate each: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
RAZORPAY_KEY_ID=rzp_test_...  RAZORPAY_KEY_SECRET=...  RAZORPAY_WEBHOOK_SECRET=...   # TEST keys first (section 10)
GEMINI_API_KEY=...   GEMINI_TEXT_MODEL=gemini-3.5-flash-lite,gemini-3.8-flash
GEMINI_IMAGE_MODEL=gemini-3.1-flash-image,gemini-3.1-flash-lite-image   # only for the AI "Generate model photo" button (needs billing)
CLOUDINARY_*=...     SMTP_*=...   MAIL_FROM=...
```
**Back up your PEPPER and JWT_SECRET somewhere safe** (a password manager). Losing the pepper means every customer password stops working.
Also edit the shop details (name, address, phone, hours, policies) in `server/config/store.js`, `client/src/config/store.js` and `client/src/config/policies.js`.

Create your admin account (do NOT run `npm run seed` on the live site; it is demo data):
```bash
cd server && npm ci --omit=dev && npm run seed:admin -- "Owner Name" you@yourdomain.in 'A-Strong-Password' && npm run check:gemini && cd ..
```

## 7. First deploy
```bash
bash deploy/deploy.sh            # builds shop + admin, copies them to /var/www/saree-store, starts the API with PM2
pm2 startup                      # prints one command starting with "sudo env PATH=..." : copy it and run it
pm2 save                         # so the API starts again after a server reboot
curl -s http://127.0.0.1:5000/api/health      # should print {"ok":true}
```
(If your Linux username is not `deploy`, edit the `cwd` path in `deploy/ecosystem.config.cjs` and the paths in the backup scripts.)

## 8. Website and https (Caddy)
```bash
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo sed -i 's/yourdomain\.in/YOUR-REAL-DOMAIN/g' /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```
Caddy fetches free https certificates by itself (your DNS records must already point to the server, and ports 80/443 must be open).
Open `https://yourdomain.in` and `https://admin.yourdomain.in`. Also check `https://yourdomain.in/sitemap.xml`.
For extra safety you can restrict the admin address to your own IP: see the commented lines at the bottom of the Caddyfile.

## 9. Backups (do not skip: M0 has none)
```bash
cp ~/saree-store/deploy/backup.sh ~/backup.sh && chmod 700 ~/backup.sh
~/backup.sh && ls -lh ~/backups               # run once now and check the file exists
crontab -e                                     # add this line (runs every night at 2:30 AM India time):
30 2 * * * /home/deploy/backup.sh >> /home/deploy/backup.log 2>&1
```
0. The backup also archives `server/public/uploads` (model photos stored on this server). If you use Cloudinary those images live there instead.
1. **Copy backups off the server regularly.** If the server dies, backups stored only on it die too. On your PC, weekly:
   `scp deploy@SERVER_IP:~/backups/saree_store-LATEST.archive.gz .`
2. **Test a restore once.** `bash ~/saree-store/deploy/restore-test.sh` restores the newest backup into a separate database
   `saree_restore_test` (your live data is untouched). Look at it in Atlas, then delete that database. A backup you never restored is not proven.
3. To restore into the real database after a disaster (this REPLACES current data, so be sure):
   `mongorestore --uri="$MONGO_URI" --gzip --archive=FILE --drop`

## 10. Razorpay (payments)
**Test mode first**
1. In the Razorpay dashboard (Test mode) generate API keys; put `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `server/.env`.
2. Dashboard > Webhooks > add: URL `https://yourdomain.in/api/payments/webhook`, a long random secret (the same value as `RAZORPAY_WEBHOOK_SECRET`),
   events `payment.captured`, `order.paid`, `payment.failed`.
3. In Razorpay settings make sure payment capture is **automatic** (otherwise "authorized" payments never become "paid" in your shop).
4. `pm2 restart saree-api --update-env`
5. Using Razorpay's documented test card/UPI details, check: pay an order (it turns Paid), close the payment window (order stays "awaiting payment" with a
   countdown, and cancels itself after 30 minutes), cancel a paid order (a refund appears in Razorpay), place a cash-on-delivery order.

**Going live**
1. Complete Razorpay's business verification (KYC). They check that your website shows contact details and the shipping, refund, privacy and terms pages
   (all built in; fill in your real details first).
2. Generate **Live** keys and a **Live** webhook (webhooks are separate per mode), update `server/.env`, then `pm2 restart saree-api --update-env`.
3. Place one small real order and refund it to confirm everything works.

## 11. Updating the site later
Upload the new zip (or `git pull`), then `bash ~/saree-store/deploy/deploy.sh`. Your `.env` files are never in the zip, so they are kept.
Useful commands: `pm2 logs saree-api` (live logs), `pm2 status`, `sudo systemctl status caddy`, `tail ~/backup.log`.

## 12. Security checklist
- [ ] Strong, unique admin password; the admin address ideally limited to your IP.
- [ ] `server/.env` has mode 600; secrets are NOT in git and not in the client code.
- [ ] Atlas Network Access allows only the server IP (no 0.0.0.0/0).
- [ ] Firewall on (22, 80, 443 only); `HOST=127.0.0.1` set; root SSH login and password login disabled.
- [ ] PEPPER and JWT_SECRET backed up. Razorpay LIVE keys only on the server.
- [ ] Backups run nightly AND a copy is kept off the server AND you have tested a restore.
- [ ] You did NOT run `npm run seed` on the live site.
- [ ] Privacy policy matches reality (chatbot messages go to Google Gemini; free-tier data may be used by Google to improve its products).

## 13. Troubleshooting
| Problem | Likely cause / fix |
|---|---|
| Site shows an https error | DNS not pointing to the server yet, or ports 80/443 closed. `sudo journalctl -u caddy -n 50` |
| Blank page after an update | Hard refresh. (The Caddyfile already forces browsers to re-check `index.html`.) |
| `502 Bad Gateway` | The API is down: `pm2 status`, `pm2 logs saree-api` |
| API says MongoDB connection failed | Server IP not in Atlas Network Access, or wrong password in `MONGO_URI` |
| Online payment says "not available" | Razorpay keys missing in `server/.env` (then restart with `--update-env`) |
| Customer paid but order stays unpaid | Webhook not set up or wrong secret. Open the order in the admin; check Razorpay > Webhooks > recent deliveries |
| Chatbot "AI service is being updated" | Model name retired: run `npm run check:gemini`, update `GEMINI_TEXT_MODEL` |
| Chatbot "busy" | Free-tier request limit reached. Wait, or enable billing for your Gemini project |
| Admin dashboard shows an error | `pm2 logs saree-api` shows the cause |
| Emails not arriving | `SMTP_*` not set (emails are only logged), or the provider needs a verified sender address |
| `mongodump` fails | Tools not installed, or server IP not allowed in Atlas |

## 14. Growing later
- More traffic or want Atlas backups: upgrade the Atlas cluster (Flex or a dedicated tier). Re-check the connection string afterwards.
- More power: resize the VPS. For heavy image traffic, Cloudinary's paid plan.
- Real money flowing through the shop: consider a second backup location and an uptime monitor that checks `/api/health`.
