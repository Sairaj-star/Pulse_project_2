# PULSE: IoT Multi-Parameter Health Monitoring

A 3D live dashboard for the ESP32 health monitoring and alert system. It shows heart rate, SpO₂, temperature and ECG, sends Telegram alerts, and works in English, Hindi and Marathi.

## Folder contents

```
pulse/
  server.js          Node server: serves the site, streams real ECG, sends Telegram alerts
  package.json       Dependencies and start command
  esp32_ecg.ino      Code to add to your ESP32 sketch for real ECG streaming
  README.md          This file
  public/
    index.html       The website (3D device, dashboard, history, report)
    manifest.json    Phone-app (PWA) settings
    sw.js            Offline helper for the PWA
    icon.svg         App icon
```

## How it works

1. The ESP32 reads the sensors and uploads heart rate, SpO₂, temperature and ECG to ThingSpeak (channel 3579817, fields 1 to 4).
2. The website reads that public channel directly, so no API key is needed on the site.
3. Optional: the ESP32 also sends raw ECG samples to `server.js`, which relays them to the browser for a real ECG trace.
4. Optional: `server.js` watches ThingSpeak and sends Telegram alerts, even when nobody has the site open.

## Run on your computer

You need Node.js 18 or newer.

```
cd pulse
npm install
npm start
```

Open http://localhost:3000 in your browser.

## Deploy on Render

1. Upload the whole `pulse` folder to a GitHub repository.
2. In Render, choose **New → Web Service** and connect the repository. This must be a **Web Service**, not a Static Site, because of `server.js`.
3. Use these settings:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
4. Add the environment variables below, then deploy.

### Environment variables

| Name | Required | What it is |
|------|----------|------------|
| `ECG_KEY` | For real ECG | A long random password. The ESP32 must send the same value. |
| `TG_TOKEN` | For Telegram alerts | The bot token from @BotFather. |
| `TG_CHATS` | For Telegram alerts | Chat IDs separated by commas: yours first, then emergency contacts. |
| `TS_CHANNEL` | No | ThingSpeak channel ID. Default is 3579817. |
| `HR_HI`, `HR_LO`, `SPO2_LO`, `T_HI` | No | Telegram alert limits. Defaults: 120 bpm, 50 bpm, 92 %, 38 °C. |

The alert limits on the website page are saved in your own browser and do not change the Telegram limits. Telegram limits come only from these variables.

## Turn on Telegram alerts

1. In Telegram, open **@BotFather**, send `/newbot`, and follow the steps. Copy the token it gives you into `TG_TOKEN`.
2. Send any message to your new bot from your account. Anyone who should get alerts (family, emergency contacts) must do the same.
3. Open `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` in a browser. Find each `"chat":{"id":...}` number.
4. Put those numbers in `TG_CHATS`, separated by commas, and redeploy.

The server checks ThingSpeak every 15 seconds. The same type of alert is sent at most once every 5 minutes.

## Turn on real ECG

ThingSpeak accepts a new reading only about every 15 seconds, so by default the website draws a simulated ECG trace locked to your live heart rate. For a real trace:

1. Set `ECG_KEY` on Render.
2. Open `esp32_ecg.ino`. Copy its code into your ESP32 sketch and set `ECG_URL` to your Render address (for example `https://pulse-xxxx.onrender.com/ecg`) and `ECG_KEY` to the same password.
3. In `setup()`, after Wi-Fi connects, start the two tasks as shown at the bottom of that file.
4. Open the website. When data arrives, the ECG panel says "Live ECG streaming from the sensor."

The AD8232 output must be on GPIO34, as in your circuit.

## Features

- 3D customer device in the hero, with an exploded view as you scroll
- 3D model of the real breadboard prototype (drag to rotate)
- Live vitals, health score, online/offline status and ECG monitor
- Alerts with editable limits, history, banner and sound
- Demo mode plus fever, low oxygen and fast heartbeat scenarios
- 24-hour and 7-day history with a downloadable PDF report
- English, Hindi and Marathi, heartbeat sound, QR code, installable on a phone

## Before you present or share

- **Regenerate your ThingSpeak Write API key** if you ever posted a screenshot showing it, then update the key in your ESP32 code.
- Keep `ECG_KEY` and `TG_TOKEN` secret. Never put them in `index.html` or in GitHub. Use Render's environment variables only.
- Use **Demo mode** if Wi-Fi or a sensor fails during a demonstration.

## Troubleshooting

| Problem | What to check |
|---------|---------------|
| Dashboard says "ESP32 offline" | The ESP32 is not sending, or the last reading is older than 2 minutes. |
| "Cannot reach ThingSpeak" | Check the internet connection and that the channel is still public. |
| ECG stays simulated | `ECG_KEY` is missing or does not match the ESP32, or the site is not served by `server.js`. |
| No Telegram messages | Each person must message the bot first. Check `TG_TOKEN` and `TG_CHATS` in Render. |
| First load is slow | Render's free plan sleeps when idle. Open the site a minute before a demonstration. |
| Heart or readings show `--` | The channel has no data for that field yet. |

## Disclaimer

PULSE is a student engineering project for monitoring and education. It is not a certified medical device and must not replace professional medical advice.
