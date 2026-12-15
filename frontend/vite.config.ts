import { readFileSync } from "node:fs";
import { Agent } from "node:https";
import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const BROWSER_ONLY_HEADERS = ["origin", "referer", "sec-fetch-site", "sec-fetch-mode", "sec-fetch-dest"];

function createS3Proxy(env: Record<string, string>): Record<string, ProxyOptions> {
  const proxyPath = env.VITE_S3_PROXY_PATH;
  const target = env.S3_PROXY_TARGET;
  const certificatePath = env.S3_PROXY_CA;

  if (!proxyPath || !target || !certificatePath) {
    return {};
  }

  const emulatorCertificate = readFileSync(certificatePath);

  return {
    [proxyPath]: {
      target,
      changeOrigin: true,
      agent: new Agent({ ca: emulatorCertificate }),
      rewrite: (path) => path.slice(proxyPath.length),
      configure: (proxy) => {
        proxy.on("proxyReq", (proxyRequest) => {
          for (const header of BROWSER_ONLY_HEADERS) {
            proxyRequest.removeHeader(header);
          }
        });
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: createS3Proxy(env),
    },
  };
});
