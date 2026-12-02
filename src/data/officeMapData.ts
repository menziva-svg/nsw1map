export type ZoneId = 'north' | 'center' | 'west' | 'east' | 'south';

export interface FloorRoom {
  id: string;
  name: string;
  floor: string;
  department: string;
  description: string;
  services: string[];
  color: string;
}

export interface BuildingInfo {
  id: string;
  name: string;
  shortName: string;
  zone: ZoneId;
  zoneLabel: string;
  category: 'building' | 'supervision' | 'hall' | 'landmark' | 'gate';
  accentColor: string;
  summary: string;
  departments: string[];
  hours: string;
  // 3D world anchor for floating label & camera focus
  labelAnchor: [number, number, number];
  cameraOffset: [number, number, number];
  entranceNodeId: string;
  rooms?: FloorRoom[];
}

export interface WaypointNode {
  id: string;
  x: number;
  z: number;
  label?: string;
}

export interface WaypointEdge {
  from: string;
  to: string;
}

export interface RouteResult {
  points: [number, number, number][];
  distanceMeters: number;
  walkMinutes: number;
  steps: string[];
}

export const BUILDINGS: BuildingInfo[] = [
  {
    id: 'building-1',
    name: 'อาคาร 1 (กลุ่มอำนวยการ)',
    shortName: 'อาคาร 1 · กลุ่มอำนวยการ',
    zone: 'west',
    zoneLabel: 'โซนทิศตะวันตก',
    category: 'building',
    accentColor: '#2563EB',
    summary:
      'อาคารหลักฝั่งตะวันตก สีขาว 2 ชั้น เป็นศูนย์กลางการบริหารงานทั่วไป งานสารบรรณ ประชาสัมพันธ์ และห้องผู้บริหารสำนักงานเขตพื้นที่การศึกษา',
    departments: [
      'กลุ่มอำนวยการ',
      'งานสารบรรณและธุรการ',
      'งานประชาสัมพันธ์',
      'กลุ่มบริหารงานบุคคล',
      'ห้องผู้อำนวยการ สพป.นครสวรรค์ เขต 1',
    ],
    hours: 'จันทร์–ศุกร์ 08:30–16:30 น.',
    labelAnchor: [-22.5, 8.8, 1.5],
    cameraOffset: [16, 13, 12],
    entranceNodeId: 'node-b1',
    rooms: [
      {
        id: 'b1-f1-reception',
        name: 'จุดบริการเบ็ดเสร็จ (One Stop Service)',
        floor: 'ชั้น 1 · ปีกเหนือ',
        department: 'กลุ่มอำนวยการ / งานสารบรรณ',
        description: 'รับ-ส่งหนังสือราชการ ติดต่อสอบถาม และประสานงานบริการประชาชน',
        services: ['รับเรื่องราวร้องทุกข์', 'ลงทะเบียนหนังสือราชการ', 'รับรองเอกสาร'],
        color: '#DBEAFE',
      },
      {
        id: 'b1-f1-pr',
        name: 'งานประชาสัมพันธ์และอาคารสถานที่',
        floor: 'ชั้น 1 · ปีกกลาง',
        department: 'กลุ่มอำนวยการ',
        description: 'เผยแพร่ข่าวสารองค์กร การจัดประชุม และดูแลยานพาหนะส่วนกลาง',
        services: ['ขอใช้ห้องประชุม', 'ติดต่อข่าวประชาสัมพันธ์', 'ประสานงานยานพาหนะ'],
        color: '#E0F2FE',
      },
      {
        id: 'b1-f2-hr',
        name: 'กลุ่มบริหารงานบุคคล',
        floor: 'ชั้น 2 · ปีกเหนือ',
        department: 'กลุ่มบริหารงานบุคคล',
        description: 'ดูแลงานสรรหา บรรจุแต่งตั้ง ย้าย โอน และทะเบียนประวัติข้าราชการครูและบุคลากร',
        services: ['ก.พ.7 อิเล็กทรอนิกส์', 'งานวิทยฐานะ', 'สรรหาและบรรจุแต่งตั้ง'],
        color: '#EDE9FE',
      },
      {
        id: 'b1-f2-exec',
        name: 'ห้องผู้อำนวยการและรองผู้อำนวยการเขตฯ',
        floor: 'ชั้น 2 · ปีกใต้',
        department: 'คณะผู้บริหาร สพป.นว.1',
        description: 'ห้องปฏิบัติงานผู้บริหารระดับเขตพื้นที่การศึกษาและห้องประชุมผู้บริหารขนาดเล็ก',
        services: ['พบผู้บริหาร', 'ประชุมกลั่นกรองนโยบาย'],
        color: '#FEF3C7',
      },
    ],
  },
  {
    id: 'supervision-cluster',
    name: 'กลุ่มอาคารนิเทศ (3 อาคาร)',
    shortName: 'อาคารนิเทศ (3 อาคาร)',
    zone: 'east',
    zoneLabel: 'โซนทิศตะวันออก',
    category: 'supervision',
    accentColor: '#0D9488',
    summary:
      'อาคารสีขาว 3 อาคารเชื่อมต่อกันตลอดแนวฝั่งตะวันออก เป็นฐานปฏิบัติงานของศึกษานิเทศก์ ศูนย์เทคโนโลยีสารสนเทศ และคลังสื่อวิชาการ',
    departments: [
      'กลุ่มนิเทศ ติดตาม และประเมินผลการจัดการศึกษา',
      'ศูนย์เทคโนโลยีสารสนเทศเพื่อการศึกษา (ICT)',
      'งานพัฒนาหลักสูตรและการเรียนรู้',
      'คลังสื่อและนวัตกรรมการสอน',
    ],
    hours: 'จันทร์–ศุกร์ 08:30–16:30 น.',
    labelAnchor: [21.5, 8.2, -0.5],
    cameraOffset: [-18, 14, 10],
    entranceNodeId: 'node-sup-2',
    rooms: [
      {
        id: 'sup-b1-main',
        name: 'อาคารนิเทศ 1 · ห้องศึกษานิเทศก์',
        floor: 'อาคารทิศเหนือ (2 ชั้น)',
        department: 'กลุ่มนิเทศ ติดตามฯ',
        description: 'ให้คำปรึกษาด้านหลักสูตร การจัดการเรียนรู้ และตรวจเยี่ยมติดตามคุณภาพสถานศึกษา',
        services: ['นิเทศหลักสูตรสถานศึกษา', 'คลินิกวิชาการ', 'งานประกันคุณภาพ'],
        color: '#CCFBF1',
      },
      {
        id: 'sup-b2-ict',
        name: 'อาคารนิเทศ 2 · ศูนย์ ICT & DLTV',
        floor: 'อาคารกลาง (2 ชั้น)',
        department: 'ศูนย์เทคโนโลยีสารสนเทศฯ',
        description: 'บริหารจัดการระบบเครือข่าย ข้อมูลสารสนเทศทางการศึกษา และระบบการสอนทางไกล',
        services: ['ระบบสารสนเทศโรงเรียน', 'ซ่อมบำรุงเครือข่าย', 'อบรมสื่อดิจิทัล'],
        color: '#D1FAE5',
      },
      {
        id: 'sup-b3-media',
        name: 'อาคารนิเทศ 3 · ศูนย์ผลิตสื่อและห้องประชุมย่อย',
        floor: 'อาคารทิศใต้ (1 ชั้น)',
        department: 'งานวิจัยและพัฒนาสื่อฯ',
        description: 'จัดเก็บและให้บริการยืม-คืนสื่อการเรียนการสอน และห้องปฏิบัติการพัฒนาสื่อสร้างสรรค์',
        services: ['ยืม-คืนสื่อการสอน', 'ห้องบันทึกสื่อวิชาการ', 'เอกสารวิจัย'],
        color: '#E0F2FE',
      },
    ],
  },
  {
    id: 'building-2',
    name: 'อาคาร 2',
    shortName: 'อาคาร 2 · นโยบาย/การเงิน',
    zone: 'south',
    zoneLabel: 'โซนทิศใต้ (ด้านขวา)',
    category: 'building',
    accentColor: '#EA580C',
    summary:
      'อาคารสีขาว 2 ชั้น ตั้งอยู่ทางทิศใต้ด้านขวาของสำนักงาน เป็นศูนย์รวมกลุ่มงานวางแผนนโยบาย การเงิน พัสดุ ส่งเสริมการศึกษา และพัฒนาครู',
    departments: [
      'กลุ่มนโยบายและแผน',
      'กลุ่มบริหารงานการเงินและสินทรัพย์',
      'กลุ่มส่งเสริมการจัดการศึกษา',
      'กลุ่มพัฒนาครูและบุคลากรทางการศึกษา',
    ],
    hours: 'จันทร์–ศุกร์ 08:30–16:30 น.',
    labelAnchor: [10.5, 8.6, 19.5],
    cameraOffset: [-4, 14, -18],
    entranceNodeId: 'node-b2',
    rooms: [
      {
        id: 'b2-f1-finance',
        name: 'กลุ่มบริหารงานการเงินและสินทรัพย์',
        floor: 'ชั้น 1 · ฝั่งตะวันออก',
        department: 'การเงิน บัญชี และพัสดุ',
        description: 'เบิกจ่ายงบประมาณ เงินเดือน จัดซื้อจัดจ้าง และทะเบียนครุภัณฑ์สถานศึกษา',
        services: ['เบิกจ่ายงบประมาณ', 'งานพัสดุและจัดซื้อจัดจ้าง', 'หนังสือรับรองภาษี'],
        color: '#FFEDD5',
      },
      {
        id: 'b2-f1-student',
        name: 'กลุ่มส่งเสริมการจัดการศึกษา',
        floor: 'ชั้น 1 · ฝั่งตะวันตก',
        department: 'กิจการนักเรียนและทุนการศึกษา',
        description: 'ดูแลทุนการศึกษา กองทุนเสมอภาคทางการศึกษา ระบบดูแลช่วยเหลือนักเรียน และกีฬา',
        services: ['ทุนการศึกษา', 'ระบบดูแลช่วยเหลือนักเรียน', 'แนะแนวและกิจกรรม'],
        color: '#FEF3C7',
      },
      {
        id: 'b2-f2-plan',
        name: 'กลุ่มนโยบายและแผน',
        floor: 'ชั้น 2 · ฝั่งตะวันออก',
        department: 'แผนงานและงบประมาณ',
        description: 'จัดทำแผนพัฒนาการศึกษา แผนปฏิบัติการประจำปี และจัดสรรงบประมาณก่อสร้าง/ซ่อมแซม',
        services: ['ขอรับจัดสรรงบลงทุน', 'ข้อมูล DMC', 'รายงานผลการดำเนินงาน'],
        color: '#FEE2E2',
      },
      {
        id: 'b2-f2-dev',
        name: 'กลุ่มพัฒนาครูและบุคลากรทางการศึกษา',
        floor: 'ชั้น 2 · ฝั่งตะวันตก',
        department: 'พัฒนาศักยภาพบุคลากร',
        description: 'ส่งเสริมการอบรมพัฒนาครูและผู้บริหารสถานศึกษา การยกย่องเชิดชูเกียรติ',
        services: ['อบรมพัฒนาครู', 'ขอเครื่องราชอิสริยาภรณ์', 'คัดเลือกครูดีเด่น'],
        color: '#FCE7F3',
      },
    ],
  },
  {
    id: 'saengthian-hall',
    name: 'ห้องประชุมแสงเทียน',
    shortName: 'ห้องประชุมแสงเทียน',
    zone: 'south',
    zoneLabel: 'โซนทิศใต้ (ด้านซ้าย)',
    category: 'hall',
    accentColor: '#D97706',
    summary:
      'อาคารหอประชุมหลักตั้งอยู่โซนทิศใต้ด้านซ้าย รองรับการจัดประชุมผู้บริหารสถานศึกษา การอบรมสัมมนาขนาดใหญ่ และพิธีการสำคัญของเขตพื้นที่ฯ',
    departments: [
      'งานโสตทัศนูปกรณ์และห้องประชุม',
      'ฝ่ายเลขานุการการจัดประชุมเขตพื้นที่ฯ',
    ],
    hours: 'เปิดใช้งานตามตารางประชุมและอบรม (08:00–17:00 น.)',
    labelAnchor: [-9.5, 8.8, 19.5],
    cameraOffset: [6, 13, -18],
    entranceNodeId: 'node-hall',
    rooms: [
      {
        id: 'hall-main',
        name: 'โถงประชุมใหญ่แสงเทียน (300 ที่นั่ง)',
        floor: 'ชั้น 1 · โถงกลาง',
        department: 'บริการประชุมและสัมมนา',
        description: 'ติดตั้งระบบเสียง โปรเจคเตอร์คู่ จอ LED และระบบประชุมทางไกล Zoom/Video Conference',
        services: ['ประชุม ผอ.โรงเรียน', 'อบรมเชิงปฏิบัติการ', 'พิธีมอบเกียรติบัตร'],
        color: '#FEF3C7',
      },
      {
        id: 'hall-vip',
        name: 'ห้องรับรองวิทยากรและควบคุมโสตฯ',
        floor: 'ชั้น 1 · ปีกข้าง',
        department: 'งานโสตทัศนูปกรณ์',
        description: 'พื้นที่เตรียมความพร้อมวิทยากรและห้องควบคุมระบบภาพ-เสียง',
        services: ['เชื่อมต่อสื่อนำเสนอ', 'รับรองผู้ทรงคุณวุฒิ'],
        color: '#FFEDD5',
      },
    ],
  },
  {
    id: 'niroj-courtyard',
    name: 'ลานนิโรจน์นภาพร',
    shortName: 'ลานนิโรจน์นภาพร',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    category: 'landmark',
    accentColor: '#0284C7',
    summary:
      'ลานจอดรถยนต์ส่วนกลางและพื้นที่อเนกประสงค์ใจกลางสำนักงาน ล้อมรอบด้วยถนนวันเวย์และร่มเงาต้นไม้ เชื่อมต่อทุกอาคารอย่างสะดวก',
    departments: ['พื้นที่จอดรถยนต์ผู้มาติดต่อและบุคลากร', 'ลานกิจกรรมกลางแจ้ง'],
    hours: 'เปิดให้บริการ 06:00–19:00 น.',
    labelAnchor: [-0.5, 4.5, -0.5],
    cameraOffset: [0, 18, 18],
    entranceNodeId: 'node-center',
  },
  {
    id: 'buddha-shrine',
    name: 'ซุ้มพระ และประตูทางเข้า (ทิศตะวันออก)',
    shortName: 'ซุ้มพระ · ทางเข้า',
    zone: 'north',
    zoneLabel: 'โซนทิศเหนือ (ตะวันออก)',
    category: 'gate',
    accentColor: '#DC2626',
    summary:
      'ประตูทางเข้าหลักด้านทิศตะวันออกติดถนนสวรรค์วิถี พร้อมป้อมรักษาความปลอดภัยและซุ้มประดิษฐานพระพุทธรูปประจำสำนักงาน',
    departments: ['ซุ้มพระพุทธรูปประจำ สพป.นว.1', 'ป้อมรักษาความปลอดภัย (ประตูทางเข้า)'],
    hours: 'เปิดประตูเข้า 06:00–20:00 น.',
    labelAnchor: [10.5, 6.4, -17.0],
    cameraOffset: [-6, 10, -14],
    entranceNodeId: 'node-entry',
  },
  {
    id: 'flagpole-exit',
    name: 'เสาธงชาติไทย และทางออก (ทิศตะวันตก)',
    shortName: 'เสาธงชาติ · ทางออก',
    zone: 'north',
    zoneLabel: 'โซนทิศเหนือ (ตะวันตก)',
    category: 'landmark',
    accentColor: '#B91C1C',
    summary:
      'จุดเคารพธงชาติบริเวณด้านหน้าอาคาร 1 ฝั่งตะวันตกติดริมถนนสวรรค์วิถี อยู่ใกล้ประตูทางออกด้านทิศตะวันตก',
    departments: ['เสาธงชาติไทยประจำสำนักงาน', 'ประตูทางออกฝั่งตะวันตก'],
    hours: 'เชิญธงชาติ 08:00 น. / ลดธง 18:00 น.',
    labelAnchor: [-18.5, 9.2, -17.5],
    cameraOffset: [10, 10, -13],
    entranceNodeId: 'node-exit',
  },
  {
    id: 'office-sign',
    name: 'ป้ายสำนักงานเขตฯ (ติดถนนสวรรค์วิถี)',
    shortName: 'ป้ายสำนักงานเขตฯ',
    zone: 'north',
    zoneLabel: 'ด้านหน้า (ทิศเหนือ)',
    category: 'landmark',
    accentColor: '#1D4ED8',
    summary:
      'ป้ายชื่อ “สำนักงานเขตพื้นที่การศึกษาประถมศึกษานครสวรรค์ เขต 1” ริมถนนสวรรค์วิถี และเต็นท์รับรองผู้มาติดต่อบริเวณด้านหน้า',
    departments: ['ป้ายสำนักงานหลัก', 'จุดรับรองผู้มาติดต่อด้านหน้า'],
    hours: 'เปิดไฟส่องสว่างอัตโนมัติช่วงกลางคืน',
    labelAnchor: [-1.0, 5.2, -20.0],
    cameraOffset: [4, 9, -15],
    entranceNodeId: 'node-north-mid',
  },
];

// Wayfinding navigation graph along the actual courtyard one-way road and pedestrian walkways
export const WAYPOINT_NODES: Record<string, WaypointNode> = {
  'node-entry': { id: 'node-entry', x: 14.5, z: -18.5, label: 'ประตูทางเข้า (ทิศตะวันออก)' },
  'node-ne': { id: 'node-ne', x: 14.5, z: -13.5, label: 'ทางแยกหน้าซุ้มพระ' },
  'node-north-mid': { id: 'node-north-mid', x: -0.5, z: -13.5, label: 'แนวถนนด้านหน้า (ทิศเหนือ)' },
  'node-nw': { id: 'node-nw', x: -15.5, z: -13.5, label: 'หัวมุมฝั่งตะวันตก' },
  'node-exit': { id: 'node-exit', x: -15.5, z: -18.5, label: 'ประตูทางออก (ทิศตะวันตก)' },
  'node-sup-1': { id: 'node-sup-1', x: 15.8, z: -9.5, label: 'หน้าอาคารนิเทศ 1' },
  'node-sup-2': { id: 'node-sup-2', x: 15.8, z: -0.5, label: 'หน้าอาคารนิเทศ 2' },
  'node-sup-3': { id: 'node-sup-3', x: 15.8, z: 8.0, label: 'หน้าอาคารนิเทศ 3' },
  'node-se': { id: 'node-se', x: 14.5, z: 12.5, label: 'มุมถนนฝั่งตะวันออกเฉียงใต้' },
  'node-b2': { id: 'node-b2', x: 10.5, z: 14.2, label: 'ทางเข้าอาคาร 2' },
  'node-south-mid': { id: 'node-south-mid', x: 0.0, z: 12.5, label: 'แนวถนนฝั่งใต้' },
  'node-hall': { id: 'node-hall', x: -9.5, z: 14.2, label: 'ทางเข้าห้องประชุมแสงเทียน' },
  'node-sw': { id: 'node-sw', x: -15.5, z: 12.5, label: 'มุมถนนฝั่งตะวันตกเฉียงใต้' },
  'node-b1': { id: 'node-b1', x: -16.8, z: 1.5, label: 'ทางเข้าอาคาร 1 (กลุ่มอำนวยการ)' },
  'node-center': { id: 'node-center', x: -0.5, z: 0.0, label: 'ลานนิโรจน์นภาพร' },
};

export const WAYPOINT_EDGES: WaypointEdge[] = [
  { from: 'node-entry', to: 'node-ne' },
  { from: 'node-ne', to: 'node-north-mid' },
  { from: 'node-north-mid', to: 'node-nw' },
  { from: 'node-nw', to: 'node-exit' },
  { from: 'node-ne', to: 'node-sup-1' },
  { from: 'node-sup-1', to: 'node-sup-2' },
  { from: 'node-sup-2', to: 'node-sup-3' },
  { from: 'node-sup-3', to: 'node-se' },
  { from: 'node-se', to: 'node-b2' },
  { from: 'node-b2', to: 'node-south-mid' },
  { from: 'node-se', to: 'node-south-mid' },
  { from: 'node-south-mid', to: 'node-hall' },
  { from: 'node-hall', to: 'node-sw' },
  { from: 'node-south-mid', to: 'node-sw' },
  { from: 'node-sw', to: 'node-b1' },
  { from: 'node-b1', to: 'node-nw' },
  { from: 'node-north-mid', to: 'node-center' },
  { from: 'node-south-mid', to: 'node-center' },
  { from: 'node-center', to: 'node-b1' },
  { from: 'node-center', to: 'node-sup-2' },
];

export function computeShortestRoute(startBuildingId: string, endBuildingId: string): RouteResult | null {
  const startB = BUILDINGS.find((b) => b.id === startBuildingId);
  const endB = BUILDINGS.find((b) => b.id === endBuildingId);
  if (!startB || !endB || startB.id === endB.id) return null;

  const startNode = startB.entranceNodeId;
  const endNode = endB.entranceNodeId;

  const adj: Record<string, { node: string; dist: number }[]> = {};
  Object.keys(WAYPOINT_NODES).forEach((k) => {
    adj[k] = [];
  });
  WAYPOINT_EDGES.forEach(({ from, to }) => {
    const a = WAYPOINT_NODES[from];
    const b = WAYPOINT_NODES[to];
    if (!a || !b) return;
    const dist = Math.hypot(a.x - b.x, a.z - b.z);
    adj[from].push({ node: to, dist });
    adj[to].push({ node: from, dist });
  });

  const distMap: Record<string, number> = {};
  const prevMap: Record<string, string | null> = {};
  const visited = new Set<string>();
  Object.keys(WAYPOINT_NODES).forEach((k) => {
    distMap[k] = Infinity;
    prevMap[k] = null;
  });
  distMap[startNode] = 0;

  while (visited.size < Object.keys(WAYPOINT_NODES).length) {
    let curr: string | null = null;
    let best = Infinity;
    for (const k of Object.keys(WAYPOINT_NODES)) {
      if (!visited.has(k) && distMap[k] < best) {
        best = distMap[k];
        curr = k;
      }
    }
    if (!curr || best === Infinity || curr === endNode) break;
    visited.add(curr);
    for (const edge of adj[curr]) {
      const alt = distMap[curr] + edge.dist;
      if (alt < distMap[edge.node]) {
        distMap[edge.node] = alt;
        prevMap[edge.node] = curr;
      }
    }
  }

  const pathIds: string[] = [];
  let trace: string | null = endNode;
  while (trace) {
    pathIds.unshift(trace);
    trace = prevMap[trace];
  }
  if (pathIds[0] !== startNode) return null;

  // Convert 1 scene unit ≈ 1.8 meters for realistic campus scale
  const meterScale = 1.8;
  const rawDist = distMap[endNode];
  const distanceMeters = Math.max(12, Math.round(rawDist * meterScale));
  const walkMinutes = Math.max(1, Math.round(distanceMeters / 65));

  const points: [number, number, number][] = pathIds.map((id) => {
    const n = WAYPOINT_NODES[id];
    return [n.x, 0.35, n.z];
  });

  const steps: string[] = [`เริ่มต้นที่ ${startB.shortName}`];
  for (let i = 1; i < pathIds.length - 1; i++) {
    const label = WAYPOINT_NODES[pathIds[i]].label;
    if (label) steps.push(`เดินผ่าน ${label}`);
  }
  steps.push(`ถึงจุดหมาย: ${endB.name}`);

  return {
    points,
    distanceMeters,
    walkMinutes,
    steps,
  };
}
