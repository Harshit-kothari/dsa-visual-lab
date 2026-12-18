import { isIPv4 } from 'node:net';
import { networkInterfaces } from 'node:os';

export function privateIPv4(ip) {
  if (!isIPv4(ip)) return false;
  const [a,b] = ip.split('.').map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function phoneInterface(address = process.env.DSA_LAN_IP, interfaces = networkInterfaces()) {
  const available = Object.entries(interfaces).flatMap(([name, addresses]) =>
    addresses.filter(row => !row.internal && privateIPv4(row.address) && isIPv4(row.netmask))
      .map(row => ({ name, address: row.address, netmask: row.netmask })));
  const wifi = available.filter(row => /wi-?fi|wlan|wireless/i.test(row.name));
  const options = address ? available.filter(row => row.address === address) : wifi.length ? wifi : available;
  if (options.length !== 1) throw new Error('Connect to Wi-Fi or set DSA_LAN_IP to one private IPv4 address on this computer.');
  return options[0];
}

export function sameNetwork(local, remote) {
  if (!privateIPv4(remote)) return false;
  const bytes = local.address.split('.').map(Number);
  const mask = local.netmask.split('.').map(Number);
  return remote.split('.').every((v,i) => (Number(v) & mask[i]) === (bytes[i] & mask[i]));
}
