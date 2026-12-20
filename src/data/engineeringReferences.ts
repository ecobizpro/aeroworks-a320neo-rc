export interface EngineeringRefEntry {
  key: string;
  shortTag: string;
  authors: string;
  year: string;
  title: string;
  publisher: string;
  scopeId: string;
  scopeEn: string;
}

export interface NomenclatureSymbol {
  symbolTex: string;
  nameId: string;
  nameEn: string;
  unit: string;
  refTag: string;
}

export const ENGINEERING_REFERENCES: EngineeringRefEntry[] = [
  {
    key: 'anderson2017',
    shortTag: 'Anderson 2017',
    authors: 'Anderson, J. D., Jr.',
    year: '2017',
    title: 'Fundamentals of Aerodynamics (6th ed.)',
    publisher: 'McGraw-Hill Education',
    scopeId: 'Tekanan dinamik (q), gaya angkat/hambat (L, D), induced drag (C_Di), bilangan Mach & Reynolds.',
    scopeEn: 'Dynamic pressure (q), lift/drag (L, D), induced drag (C_Di), Mach & Reynolds numbers.',
  },
  {
    key: 'anderson2016',
    shortTag: 'Anderson 2016',
    authors: 'Anderson, J. D., Jr.',
    year: '2016',
    title: 'Introduction to Flight (8th ed.)',
    publisher: 'McGraw-Hill Education',
    scopeId: 'Kecepatan stall (V_stall), faktor beban (n), laju tanjak (RoC), dan performa terbang tunak.',
    scopeEn: 'Stall speed (V_stall), load factor (n), rate of climb (RoC), and steady flight performance.',
  },
  {
    key: 'raymer2018',
    shortTag: 'Raymer 2018',
    authors: 'Raymer, D. P.',
    year: '2018',
    title: 'Aircraft Design: A Conceptual Approach (6th ed.)',
    publisher: 'AIAA Education Series',
    scopeId: 'Wing loading (W/S), rasio T/W, jarak lepas landas (s_TO), koefisien volume ekor (V_H, V_V), Static Margin.',
    scopeEn: 'Wing loading (W/S), T/W ratio, takeoff distance (s_TO), tail volume ratios (V_H, V_V), Static Margin.',
  },
  {
    key: 'roskam2005',
    shortTag: 'Roskam Pt. VI',
    authors: 'Roskam, J.',
    year: '2005',
    title: 'Airplane Design, Part VI: Preliminary Calculation of Aerodynamic, Thrust & Power Characteristics',
    publisher: 'DARcorporation',
    scopeId: 'Dekomposisi hambatan (C_D0, flap, gear, spoiler, cuaca) dan koefisien gaya angkat high-lift.',
    scopeEn: 'Drag buildup (C_D0, flap, gear, spoiler, weather) and high-lift device increments.',
  },
  {
    key: 'sadraey2013',
    shortTag: 'Sadraey 2013',
    authors: 'Sadraey, M. H.',
    year: '2013',
    title: 'Aircraft Design: A Systems Engineering Approach',
    publisher: 'John Wiley & Sons',
    scopeId: 'Penentuan ukuran empennage, posisi CG / Neutral Point, dan estimasi torsi engsel kendali.',
    scopeEn: 'Empennage sizing, CG / Neutral Point envelope, and control surface hinge torque sizing.',
  },
  {
    key: 'etkin1996',
    shortTag: 'Etkin & Reid 1996',
    authors: 'Etkin, B., & Reid, L. D.',
    year: '1996',
    title: 'Dynamics of Flight: Stability and Control (3rd ed.)',
    publisher: 'John Wiley & Sons',
    scopeId: 'Momen stabilitas dan kendali 3-sumbu (Roll, Pitch, Yaw) pada sumbu badan pesawat.',
    scopeEn: '3-axis body-frame stability and control moments (Roll, Pitch, Yaw).',
  },
  {
    key: 'gudmundsson2022',
    shortTag: 'Gudmundsson 2022',
    authors: 'Gudmundsson, S.',
    year: '2022',
    title: 'General Aviation Aircraft Design: Applied Methods and Procedures (2nd ed.)',
    publisher: 'Butterworth-Heinemann',
    scopeId: 'Cubic Wing Loading (WCL) pesawat model/RC, sizing torsi servo, dan ketahanan propulsi elektrik.',
    scopeEn: 'Cubic Wing Loading (WCL) for scale/RC aircraft, servo torque sizing, and electric endurance.',
  },
  {
    key: 'mattingly2006',
    shortTag: 'Mattingly 2006',
    authors: 'Mattingly, J. D.',
    year: '2006',
    title: 'Elements of Propulsion: Gas Turbines and Rockets',
    publisher: 'AIAA Education Series',
    scopeId: 'Persamaan gaya dorong momentum turbojet dan kecepatan keluar semburan cakram (V_jet).',
    scopeEn: 'Turbojet momentum thrust equation and actuator disk exhaust jet velocity (V_jet).',
  },
  {
    key: 'iso2533',
    shortTag: 'ISO 2533:1975',
    authors: 'ISO / NASA',
    year: '1975/1976',
    title: 'Standard Atmosphere (ISO 2533:1975 & U.S. Standard Atmosphere, NASA-TM-X-74335)',
    publisher: 'ISO / U.S. GPO',
    scopeId: 'Model atmosfer standar troposfer: suhu T(h), tekanan p(h), kerapatan udara ρ(h), dan viskositas μ.',
    scopeEn: 'Tropospheric standard atmosphere model: temperature T(h), pressure p(h), density ρ(h), viscosity μ.',
  },
];

export const AERO_NOMENCLATURE: NomenclatureSymbol[] = [
  { symbolTex: 'q', nameId: 'Tekanan dinamik', nameEn: 'Dynamic pressure', unit: 'Pa (N/m²)', refTag: 'Anderson 2017' },
  { symbolTex: 'C_L, C_D', nameId: 'Koefisien gaya angkat & hambat', nameEn: 'Lift & drag coefficients', unit: '—', refTag: 'Anderson 2017' },
  { symbolTex: 'C_{D0}, C_{Di}', nameId: 'Hambat parasitik & induksi', nameEn: 'Zero-lift & induced drag', unit: '—', refTag: 'Roskam Pt. VI' },
  { symbolTex: 'AR, e', nameId: 'Aspect ratio & faktor efisiensi Oswald', nameEn: 'Aspect ratio & Oswald factor', unit: '—', refTag: 'Raymer 2018' },
  { symbolTex: 'L, W, T, D', nameId: 'Angkat, berat, dorong, hambat', nameEn: 'Lift, weight, thrust, drag', unit: 'N', refTag: 'Anderson 2016' },
  { symbolTex: 'n', nameId: 'Faktor beban (L/W)', nameEn: 'Load factor (L/W)', unit: 'g', refTag: 'Anderson 2016' },
  { symbolTex: 'M, Re', nameId: 'Bilangan Mach & Reynolds', nameEn: 'Mach & Reynolds numbers', unit: '—', refTag: 'Anderson 2017' },
  { symbolTex: '\\rho, p, T', nameId: 'Densitas, tekanan & suhu udara', nameEn: 'Air density, pressure, temp.', unit: 'kg/m³, Pa, K', refTag: 'ISO 2533:1975' },
  { symbolTex: '\\bar{c}', nameId: 'Mean Aerodynamic Chord (MAC)', nameEn: 'Mean Aerodynamic Chord (MAC)', unit: 'm', refTag: 'Raymer 2018' },
];

export const RC_DESIGN_NOMENCLATURE: NomenclatureSymbol[] = [
  { symbolTex: 'W/S', nameId: 'Beban sayap (Wing Loading)', nameEn: 'Wing loading', unit: 'g/dm²', refTag: 'Raymer 2018' },
  { symbolTex: '\\text{WCL}', nameId: 'Wing Cube Loading (m / S^1.5)', nameEn: 'Wing Cube Loading (m / S^1.5)', unit: 'kg/m³', refTag: 'Gudmundsson 2022' },
  { symbolTex: 'T/W', nameId: 'Rasio daya dorong terhadap berat', nameEn: 'Thrust-to-weight ratio', unit: '—', refTag: 'Raymer 2018' },
  { symbolTex: 'V_{\\text{TO}}, s_{\\text{TO}}', nameId: 'Kecepatan & jarak lepas landas', nameEn: 'Takeoff speed & ground roll', unit: 'm/s, m', refTag: 'Raymer 2018' },
  { symbolTex: 'V_{\\text{jet}}', nameId: 'Kecepatan semburan EDF/nozzle', nameEn: 'EDF/nozzle efflux velocity', unit: 'm/s', refTag: 'Mattingly 2006' },
  { symbolTex: 'V_H, V_V', nameId: 'Koefisien volume ekor H & V', nameEn: 'Horiz. & vert. tail volume ratios', unit: '—', refTag: 'Raymer 2018' },
  { symbolTex: '\\text{SM}', nameId: 'Static Margin (x_NP − x_CG)', nameEn: 'Static Margin (x_NP − x_CG)', unit: '% MAC', refTag: 'Sadraey 2013' },
  { symbolTex: '\\tau_{\\text{servo}}', nameId: 'Torsi engsel servo minimum (×SF)', nameEn: 'Min. servo hinge torque (×SF)', unit: 'kg·cm', refTag: 'Sadraey 2013' },
];
