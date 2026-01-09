import { BRAND_NAME } from "../branding";

export default function Head() {
  return (
    <>
      <title>Bots — {BRAND_NAME}</title>
      <meta name="description" content="Create, manage, upgrade, start/stop, and monitor your bots with per-plan and per-tier quotas." />
    </>
  );
}
