export const routeColors = ['#b5f36d', '#70c8d6', '#d2a4ff']

export const demoRoutes = [
  {
    id: 'north',
    name: 'Northern bypass',
    highway: 'I-90  ·  I-25',
    miles: 1091,
    duration: 16.5,
    eta: 'Tue, 9:42 AM',
    path: 'M 620 249 C 580 212, 548 178, 497 177 C 450 177, 417 214, 380 265',
    points: [
      { x: 585, y: 220, place: 'Madison, WI', mile: 145, wind: 18, rain: 0.02, snow: 0 },
      { x: 535, y: 181, place: 'Rochester, MN', mile: 322, wind: 27, rain: 0.12, snow: 0 },
      { x: 483, y: 179, place: 'Sioux Falls, SD', mile: 520, wind: 22, rain: 0.04, snow: 0 },
      { x: 436, y: 210, place: 'Rapid City, SD', mile: 731, wind: 37, rain: 0.1, snow: 0 },
      { x: 397, y: 243, place: 'Cheyenne, WY', mile: 922, wind: 31, rain: 0.02, snow: 0.2 },
    ],
  },
  {
    id: 'central',
    name: 'Central express',
    highway: 'I-80  ·  I-76',
    miles: 1004,
    duration: 15.2,
    eta: 'Tue, 8:24 AM',
    path: 'M 620 249 C 572 251, 530 259, 485 263 C 447 266, 414 278, 380 294',
    points: [
      { x: 571, y: 250, place: 'Des Moines, IA', mile: 190, wind: 29, rain: 0.12, snow: 0 },
      { x: 526, y: 258, place: 'Omaha, NE', mile: 365, wind: 36, rain: 0.16, snow: 0 },
      { x: 482, y: 264, place: 'Kearney, NE', mile: 548, wind: 39, rain: 0.08, snow: 0 },
      { x: 436, y: 276, place: 'North Platte, NE', mile: 728, wind: 32, rain: 0.03, snow: 0 },
      { x: 399, y: 287, place: 'Sterling, CO', mile: 911, wind: 23, rain: 0, snow: 0 },
    ],
  },
  {
    id: 'south',
    name: 'Southern route',
    highway: 'I-70  ·  I-76',
    miles: 1068,
    duration: 16,
    eta: 'Tue, 9:12 AM',
    path: 'M 620 249 C 596 293, 555 323, 509 325 C 462 327, 426 315, 380 294',
    points: [
      { x: 589, y: 293, place: 'Springfield, IL', mile: 172, wind: 24, rain: 0.03, snow: 0 },
      { x: 550, y: 318, place: 'St. Louis, MO', mile: 348, wind: 28, rain: 0.08, snow: 0 },
      { x: 506, y: 325, place: 'Kansas City, MO', mile: 542, wind: 42, rain: 0.36, snow: 0 },
      { x: 461, y: 322, place: 'Salina, KS', mile: 736, wind: 47, rain: 0.18, snow: 0 },
      { x: 414, y: 310, place: 'Colby, KS', mile: 929, wind: 39, rain: 0.05, snow: 0 },
    ],
  },
]
