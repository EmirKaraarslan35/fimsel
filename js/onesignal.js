const APP_ID = "ebef9b8e-c448-49e3-97b4-48902f5f5674";
const REST_API_KEY = "ebef9b8e-c448-49e3-97b4-48902f5f5674"; // Kullanıcıdan alınacak

export function initOneSignal() {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    OneSignalDeferred.push(async function(OneSignal) {
        await OneSignal.init({
            appId: APP_ID,
            safari_web_id: "",
            notifyButton: {
                enable: false,
            },
            promptOptions: {
                slidedown: {
                    prompts: [
                        {
                            type: "push",
                            autoPrompt: true,
                            text: {
                                actionMessage: "Sana yeni filmleri ve planları haber verebilmemiz için bildirimlere izin verir misin?",
                                acceptButton: "İzin Ver",
                                cancelButton: "Sonra"
                            },
                            delay: {
                                pageViews: 1,
                                timeDelay: 2
                            }
                        }
                    ]
                }
            }
        });
        
        // Push izni henüz verilmemişse pencereyi göster
        OneSignal.Slidedown.promptPush();
        
        console.log("OneSignal Başlatıldı!");
    });
}

// REST API kullanarak Push Notification Gönderme Fonksiyonu
export async function sendPushNotification(message) {
    if (REST_API_KEY === "BURAYA_API_KEY_GELECEK") {
        console.log("Push Notification gönderilemedi: REST API Key eksik.");
        return;
    }

    const payload = {
        app_id: APP_ID,
        included_segments: ["Total Subscriptions"], // Herkese gönder
        contents: {
            "en": message,
            "tr": message
        },
        headings: {
            "en": "FİMSEL Bildirimi",
            "tr": "FİMSEL Bildirimi"
        }
    };

    try {
        const response = await fetch("https://onesignal.com/api/v1/notifications", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Basic ${REST_API_KEY}`
            },
            body: JSON.stringify(payload)
        });
        
        const data = await response.json();
        console.log("Push Notification Gönderildi:", data);
    } catch (error) {
        console.error("Push Notification Gönderme Hatası:", error);
    }
}
