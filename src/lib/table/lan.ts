import "server-only";
import { networkInterfaces } from "node:os";

/** Addresses of this computer on the Wi-Fi, so a phone can open the app while testing. */
export function lanAddresses(): string[] {
  const all = Object.entries(networkInterfaces()).flatMap(([name, list]) =>
    (list ?? []).filter((a) => a.family === "IPv4" && !a.internal).map((a) => ({ name, ip: a.address })),
  );
  // Wi-Fi first, virtual adapters (WSL, VirtualBox, VPN) last
  const rank = ({ name, ip }: { name: string; ip: string }) =>
    (/wi-?fi|wlan|wireless/i.test(name) ? 0 : 1) + (/virtual|vethernet|vmware|docker|wsl|vpn|tap/i.test(name) ? 5 : 0) + (ip.startsWith("169.254") ? 9 : 0);
  return all.sort((a, b) => rank(a) - rank(b)).map((a) => a.ip);
}
