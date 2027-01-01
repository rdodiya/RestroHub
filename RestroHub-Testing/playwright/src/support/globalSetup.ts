import { loadEnv, EnvError } from '../config/env';

// Reachability only: any HTTP response means the web app is up.
export default async function globalSetup(): Promise<void> {
  let url: string;
  try {
    url = loadEnv(process.env).webUrl.href;
  } catch (e) {
    if (e instanceof EnvError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
  try {
    await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch {
    console.error(`Web app not reachable at ${url}. Start it (npm run dev in RestroHub-FrontEnd) or fix RH_WEB_URL.`);
    process.exit(1);
  }
}
