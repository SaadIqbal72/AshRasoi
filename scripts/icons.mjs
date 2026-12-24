/**
 * Builds src/global/components/icons/ (one small file per icon, plus index.js) from Iconify icon sets (https://iconify.design).
 *
 * The icons are copied into the app, so pages never wait for an icon server and nothing breaks offline.
 * Each icon keeps the props the old Phosphor icons had: className, style, size, color and weight.
 *   weight "regular" (default)  Solar line duotone, the two-tone outline
 *   weight "bold"               Solar linear, the plain outline
 *   weight "fill"               Solar bold, the filled shape
 *
 * To add an icon: add a line to MAP, then run `npm run icons`.
 * Browse the sets at https://icon-sets.iconify.design/solar/ (also ri for brand logos, mingcute for food).
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { getIconData } from '@iconify/utils';

const require = createRequire(import.meta.url);
const SETS = { solar: require('@iconify-json/solar/icons.json'), ri: require('@iconify-json/ri/icons.json'), mingcute: require('@iconify-json/mingcute/icons.json') };

// name in the code -> icon. "solar:x" gets the four Solar styles; "line:" means plain outline only
// (arrows, carets, ticks), where a two-tone look only blurs a small mark.
const MAP = {
  // marks and arrows
  Plus: 'mingcute:add', Minus: 'mingcute:minimize', X: 'mingcute:close', XCircle: 'solar:close-circle', Check: 'mingcute:check', CheckCircle: 'solar:check-circle',
  ArrowRight: 'line:arrow-right', ArrowLeft: 'line:arrow-left', ArrowUp: 'line:arrow-up', ArrowDown: 'line:arrow-down', ArrowUpRight: 'line:arrow-right-up',
  ArrowSquareOut: 'solar:square-arrow-right-up', ArrowsClockwise: 'solar:refresh', ArrowClockwise: 'solar:refresh', ArrowCounterClockwise: 'solar:restart',
  ArrowsOut: 'solar:maximize', ArrowsIn: 'solar:minimize', ArrowsLeftRight: 'solar:transfer-horizontal', ArrowsDownUp: 'solar:sort-vertical',
  CaretRight: 'line:alt-arrow-right', CaretLeft: 'line:alt-arrow-left', CaretDown: 'line:alt-arrow-down', CaretUp: 'line:alt-arrow-up',
  DoubleCaretRight: 'line:double-alt-arrow-right', DotsThree: 'solar:menu-dots', List: 'line:hamburger-menu', SidebarSimple: 'solar:sidebar-minimalistic',
  CornersOut: 'solar:full-screen', Crosshair: 'solar:target', NavigationArrow: 'solar:gps', Backspace: 'solar:backspace',
  // people
  User: 'solar:user', Users: 'solar:users-group-rounded', UsersThree: 'solar:users-group-two-rounded', UserPlus: 'solar:user-plus', UserCircle: 'solar:user-circle',
  UserList: 'solar:user-id', IdentificationCard: 'solar:user-id', AddressBook: 'solar:notebook', Fingerprint: 'solar:fingerprint', Wheelchair: 'solar:accessibility',
  HandPalm: 'solar:hand-stars', HandGrabbing: 'solar:hand-shake', HandCoins: 'solar:hand-money', Headset: 'solar:headphones-round-sound', Robot: 'solar:bot', Brain: 'solar:brain',
  // food and the restaurant
  ForkKnife: 'solar:fork-knife', CookingPot: 'mingcute:soup-pot-2', ChefHat: 'solar:chef-hat', Fire: 'solar:fire', Flame: 'solar:flame', Pepper: 'solar:fire-minimalistic',
  Hamburger: 'solar:burger', Coffee: 'solar:cup-hot', Wine: 'solar:wineglass', Cake: 'solar:cake', Leaf: 'solar:leaf', Plant: 'solar:leaf', Flask: 'solar:flask',
  Armchair: 'solar:armchair', Couch: 'solar:sofa', Table: 'mingcute:table-2', CallBell: 'solar:bell-bing', Storefront: 'solar:shop', Umbrella: 'solar:umbrella',
  Moped: 'solar:scooter', Truck: 'solar:delivery', Package: 'solar:box', Cube: 'solar:box-minimalistic', Broom: 'solar:broom', Wrench: 'solar:wrench',
  Confetti: 'solar:confetti', Heart: 'solar:heart', Crown: 'solar:crown-star', Sparkle: 'solar:magic-stick-3', Star: 'solar:star', SealCheck: 'solar:verified-check', ShieldCheck: 'solar:shield-check',
  // money
  Money: 'solar:banknote', Coins: 'solar:dollar', Wallet: 'solar:wallet', CreditCard: 'solar:card', Receipt: 'solar:bill-list', Percent: 'solar:sale', Tag: 'solar:tag-price',
  ShoppingCart: 'solar:cart-large-2', ShoppingBag: 'solar:bag-4', Handbag: 'solar:bag-3', Scales: 'solar:scale',
  // time
  Clock: 'solar:clock-circle', Timer: 'solar:stopwatch', Hourglass: 'solar:hourglass-line', HourglassMedium: 'solar:hourglass',
  CalendarBlank: 'solar:calendar', CalendarCheck: 'solar:calendar-mark', CalendarPlus: 'solar:calendar-add',
  // places and contact
  MapPin: 'solar:map-point', House: 'solar:home-2', Briefcase: 'solar:case-round', Globe: 'solar:global', Phone: 'solar:phone-calling-rounded',
  Envelope: 'solar:letter', EnvelopeSimple: 'solar:letter', EnvelopeOpen: 'solar:letter-opened', PaperPlaneTilt: 'solar:plain', PaperPlaneRight: 'solar:plain-2',
  ChatCircleDots: 'solar:chat-round-dots', ChatCircleText: 'solar:chat-round-line', ChatText: 'solar:chat-square-like', ChatsCircle: 'solar:chat-round-call',
  Bell: 'solar:bell', BellSimple: 'solar:bell', BellRinging: 'solar:bell-bing', Megaphone: 'solar:megaphone', Microphone: 'solar:microphone',
  SpeakerHigh: 'solar:volume-loud', SpeakerSlash: 'solar:volume-cross', WifiHigh: 'solar:wi-fi-router-minimalistic', PlugsConnected: 'solar:plug-circle',
  WhatsappLogo: 'ri:whatsapp', InstagramLogo: 'ri:instagram', FacebookLogo: 'ri:facebook-circle', TiktokLogo: 'ri:tiktok',
  // screens and files
  Desktop: 'solar:monitor', DeviceMobile: 'solar:smartphone', QrCode: 'solar:qr-code', Printer: 'solar:printer', Camera: 'solar:camera', Image: 'solar:gallery',
  CameraPlus: 'solar:camera-add', Upload: 'solar:upload-minimalistic', Download: 'solar:download-minimalistic', Copy: 'solar:copy', FloppyDisk: 'solar:diskette', Database: 'solar:database',
  FileText: 'solar:file-text', ClipboardText: 'solar:clipboard-text', NotePencil: 'solar:pen-new-square', NoteBlank: 'solar:notes', PencilSimple: 'solar:pen',
  BookOpen: 'solar:book-2', ListBullets: 'solar:list', ListChecks: 'solar:checklist', Stack: 'solar:layers', SquaresFour: 'solar:widget', TreeStructure: 'solar:structure',
  ChartBar: 'solar:chart-2', ChartLineUp: 'solar:graph-up', ChartPieSlice: 'solar:pie-chart-2', TrendUp: 'solar:graph-new-up', Hash: 'solar:hashtag',
  // states
  Info: 'solar:info-circle', Question: 'solar:question-circle', Warning: 'solar:danger-triangle', WarningCircle: 'solar:danger-circle', Prohibit: 'solar:forbidden-circle',
  Lightning: 'solar:bolt', Lifebuoy: 'solar:help', Eye: 'solar:eye', EyeSlash: 'solar:eye-closed', LockKey: 'solar:lock-keyhole', LockSimple: 'solar:lock',
  Trash: 'solar:trash-bin-trash', Gear: 'solar:settings', SignOut: 'solar:logout-2', SignIn: 'solar:login-2', MagnifyingGlass: 'solar:magnifer',
  Play: 'solar:play', Pause: 'solar:pause',
};

function body(set, name) {
  const d = getIconData(SETS[set], name);
  if (!d) return null;
  return { body: d.body, w: d.width ?? SETS[set].width ?? 16, h: d.height ?? SETS[set].height ?? 16 };
}

function styles(spec) {
  const [set, name] = spec.split(':');
  const pick = (...names) => { for (const n of names) { const b = body(set === 'line' ? 'solar' : set, n); if (b) return b; } throw new Error(`No icon ${spec} (${names.join(', ')})`); };
  if (set === 'line') { const l = pick(`${name}-linear`); return { regular: l, bold: l, fill: pick(`${name}-bold`), duotone: pick(`${name}-bold-duotone`, `${name}-bold`) }; }
  if (set === 'solar') return {
    regular: pick(`${name}-line-duotone`, `${name}-linear`), bold: pick(`${name}-linear`),
    fill: pick(`${name}-bold`), duotone: pick(`${name}-bold-duotone`, `${name}-bold`),
  };
  const line = pick(`${name}-line`), fill = pick(`${name}-fill`, `${name}-line`);
  return { regular: line, bold: line, fill, duotone: fill };
}

// one file per icon, so a page only downloads the icons it uses
const dir = new URL('../src/global/components/icons/', import.meta.url);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const head = '/* Made by scripts/icons.mjs from Iconify icon sets (Solar, Remix Icon, MingCute). Do not edit by hand: change the script and run `npm run icons`. */';
const names = [];
for (const [key, spec] of Object.entries(MAP)) {
  const s = styles(spec);
  const box = s.regular;
  const parts = ['regular', 'bold', 'fill'].map((k) => (k !== 'regular' && s[k].body === s.regular.body ? 'null' : JSON.stringify(s[k].body)));
  writeFileSync(new URL(`${key}.jsx`, dir), `${head}\nimport { icon } from '../icon-base';\n\nexport const ${key} = /* @__PURE__ */ icon('${key}', ${box.w}, ${box.h}, ${parts.join(', ')});\n`);
  names.push(key);
}
writeFileSync(new URL('index.js', dir), `${head}\n${names.map((n) => `export { ${n} } from './${n}';`).join('\n')}\n`);
writeFileSync(new URL('package.json', dir), JSON.stringify({ sideEffects: false }, null, 2) + '\n');
console.log(`${names.length} icons written`);
