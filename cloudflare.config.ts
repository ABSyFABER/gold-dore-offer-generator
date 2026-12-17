import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "a31f1e51e753041493bf23a41b91d110",
  worker: defineWorker({
    name: "gold-dore-offer-generator",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-13",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: [
        "/*",
        "!/_next/static/*",
        "!/*/_next/static/*",
        "!/logos/*",
        "!/icons/*",
        "!/favicon.ico",
        "!/icon.png",
        "!/apple-touch-icon.png",
        "!/manifest.webmanifest",
        "!/sw.js",
        "!/offline.html",
      ],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        id: "01058b57-c465-4235-bf63-c399cf502ad4",
        name: "gold-dore-offer-db",
      }),
      NEXT_PUBLIC_BOOKING_URL: bindings.text(
        "https://calendar.app.google/RqKCxg4WwThiYmhk7"
      ),
      NOTIFICATION_EMAIL_TO: bindings.text("gold@absyfaberconsulting.de"),
      NOTIFICATION_EMAIL_FROM: bindings.text(
        "Gold Offer Generator <notifications@absyfaberconsulting.de>"
      ),
      ADMIN_PASSWORD: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
    },
  }),
});
