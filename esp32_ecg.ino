// Add to your existing sketch: streams real ECG (AD8232 on GPIO34) to the PULSE server.
// Keep your ThingSpeak code as it is. Replace the URL and key below.
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
const char* ECG_URL = "https://YOUR-APP.onrender.com/ecg";
const char* ECG_KEY = "SAME_AS_ECG_KEY_ON_RENDER";
volatile int16_t ring[600]; volatile int wr = 0, rd = 0;

void sampleTask(void*) {            // about 143 samples per second
  for (;;) { ring[wr] = analogRead(34); wr = (wr + 1) % 600; vTaskDelay(7 / portTICK_PERIOD_MS); }
}
void sendTask(void*) {              // one small batch every half second
  WiFiClientSecure cl; cl.setInsecure(); HTTPClient h; h.setReuse(true);
  for (;;) {
    vTaskDelay(500 / portTICK_PERIOD_MS);
    if (WiFi.status() != WL_CONNECTED) continue;
    String b = "{\"samples\":["; int n = 0;
    while (rd != wr && n < 100) { if (n) b += ','; b += ring[rd]; rd = (rd + 1) % 600; n++; }
    if (!n) continue;
    b += "]}";
    h.begin(cl, ECG_URL); h.addHeader("Content-Type", "application/json"); h.addHeader("x-key", ECG_KEY);
    h.POST(b); h.end();
  }
}
// In setup(), after WiFi connects:
//   xTaskCreatePinnedToCore(sampleTask, "ecgS", 2048, NULL, 1, NULL, 1);
//   xTaskCreatePinnedToCore(sendTask,   "ecgT", 8192, NULL, 1, NULL, 0);
