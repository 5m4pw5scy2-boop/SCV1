/*
 * Demo-data för SCV-kartan.
 * Barerna är påhittade exempel placerade i riktiga Göteborgsområden.
 * hours: [öppnar, stänger] i hela timmar. Stänger < öppnar betyder efter midnatt.
 */
window.SCV_STATIONS = [
  { id: "GBG-01", name: "Kanalbaren",        area: "Inom Vallgraven", street: "Magasinsgatan",      lat: 57.7036, lon: 11.9628, hours: [16, 1],  available: 6, slots: 8 },
  { id: "GBG-02", name: "Bar Spinnrocken",   area: "Haga",            street: "Haga Nygata",        lat: 57.6991, lon: 11.9583, hours: [15, 0],  available: 3, slots: 8 },
  { id: "GBG-03", name: "Linnékällaren",     area: "Linné",           street: "Linnégatan",         lat: 57.6952, lon: 11.9522, hours: [17, 1],  available: 7, slots: 8 },
  { id: "GBG-04", name: "Torgets Vinbar",    area: "Järntorget",      street: "Järntorget",         lat: 57.6999, lon: 11.9538, hours: [16, 1],  available: 1, slots: 8 },
  { id: "GBG-05", name: "Långgatans Pub",    area: "Masthugget",      street: "Andra Långgatan",    lat: 57.6987, lon: 11.9458, hours: [15, 3],  available: 5, slots: 8 },
  { id: "GBG-06", name: "Avenyterrassen",    area: "Avenyn",          street: "Kungsportsavenyn",   lat: 57.7004, lon: 11.9748, hours: [11, 2],  available: 4, slots: 8 },
  { id: "GBG-07", name: "Götaplatsens Bar",  area: "Avenyn",          street: "Götaplatsen",        lat: 57.6978, lon: 11.9786, hours: [17, 2],  available: 0, slots: 8 },
  { id: "GBG-08", name: "Stigbergets Bar",   area: "Majorna",         street: "Stigbergstorget",    lat: 57.6984, lon: 11.9372, hours: [16, 0],  available: 8, slots: 8 },
  { id: "GBG-09", name: "Bommens Brygga",    area: "Lilla Bommen",    street: "Lilla Bommen",       lat: 57.7101, lon: 11.9668, hours: [11, 23], available: 5, slots: 8 },
  { id: "GBG-10", name: "Mariaplans Krog",   area: "Majorna",         street: "Mariaplan",          lat: 57.6908, lon: 11.9196, hours: [16, 0],  available: 2, slots: 8 },
  { id: "GBG-11", name: "Vasa Vinbar",       area: "Vasastan",        street: "Vasagatan",          lat: 57.6983, lon: 11.9676, hours: [16, 1],  available: 6, slots: 8 },
  { id: "GBG-12", name: "Kajskjul Bar",      area: "Lindholmen",      street: "Lindholmspiren",     lat: 57.7086, lon: 11.9388, hours: [11, 1],  available: 4, slots: 8 },
  { id: "GBG-13", name: "Hedens Sportbar",   area: "Heden",           street: "Södra vägen",        lat: 57.7003, lon: 11.9812, hours: [14, 1],  available: 3, slots: 8 }
];

/* "Du är här" i demon: Brunnsparken */
window.SCV_DEMO_POSITION = { lat: 57.7066, lon: 11.9683, label: "Brunnsparken" };

/*
 * Förenklad geometri för centrala Göteborg, [lat, lon].
 * Ritad för hand efter ungefärliga koordinater. Inte en exakt karta.
 */
window.SCV_GEO = {
  bounds: { latMin: 57.683, latMax: 57.723, lonMin: 11.903, lonMax: 12.002 },
  river: [
    // Södra stranden, öst till väst
    [57.7260, 12.0200], [57.7200, 11.9950], [57.7160, 11.9830], [57.7130, 11.9740],
    [57.7120, 11.9660], [57.7095, 11.9610], [57.7068, 11.9575], [57.7048, 11.9520],
    [57.7032, 11.9450], [57.7012, 11.9370], [57.6992, 11.9290], [57.6966, 11.9205],
    [57.6940, 11.9120], [57.6912, 11.9000], [57.6880, 11.8800],
    // Norra stranden (Hisingen), väst till öst
    [57.6990, 11.8800], [57.7008, 11.9000], [57.7022, 11.9120], [57.7040, 11.9220],
    [57.7062, 11.9320], [57.7076, 11.9400], [57.7092, 11.9480], [57.7112, 11.9550],
    [57.7145, 11.9620], [57.7168, 11.9700], [57.7192, 11.9800], [57.7232, 11.9920],
    [57.7300, 12.0200]
  ],
  canals: [
    // Vallgraven
    [[57.7052, 11.9525], [57.7020, 11.9560], [57.7024, 11.9612], [57.7030, 11.9650],
     [57.7036, 11.9668], [57.7041, 11.9692], [57.7052, 11.9722], [57.7068, 11.9748],
     [57.7090, 11.9762], [57.7122, 11.9772], [57.7150, 11.9785]],
    // Stora Hamnkanalen
    [[57.7071, 11.9580], [57.7068, 11.9630], [57.7066, 11.9680]]
  ],
  parks: [
    { name: "Slottsskogen", ring: [[57.6925, 11.9355], [57.6920, 11.9480], [57.6890, 11.9530], [57.6838, 11.9520], [57.6815, 11.9440], [57.6830, 11.9330], [57.6880, 11.9300]] },
    { name: "Trädgårdsföreningen", ring: [[57.7056, 11.9705], [57.7064, 11.9736], [57.7082, 11.9758], [57.7072, 11.9790], [57.7050, 11.9770], [57.7042, 11.9725]] },
    { name: "Kungsparken", ring: [[57.7020, 11.9568], [57.7016, 11.9615], [57.7024, 11.9660], [57.7034, 11.9690], [57.7029, 11.9696], [57.7018, 11.9662], [57.7010, 11.9614], [57.7013, 11.9566]] },
    { name: "Heden", ring: [[57.7032, 11.9790], [57.7030, 11.9845], [57.7004, 11.9842], [57.7006, 11.9788]] },
    { name: "Skansparken", ring: [[57.6968, 11.9500], [57.6965, 11.9535], [57.6948, 11.9538], [57.6950, 11.9502]] },
    { name: "Näckrosdammen", ring: [[57.6955, 11.9705], [57.6950, 11.9760], [57.6925, 11.9762], [57.6928, 11.9705]] }
  ],
  roads: [
    { major: true,  pts: [[57.7045, 11.9693], [57.7012, 11.9745], [57.6972, 11.9800]] },                 // Kungsportsavenyn
    { major: true,  pts: [[57.6998, 11.9532], [57.6962, 11.9524], [57.6925, 11.9515], [57.6880, 11.9510]] }, // Linnégatan
    { major: true,  pts: [[57.6992, 11.9530], [57.6990, 11.9460], [57.6988, 11.9400], [57.6986, 11.9370]] }, // Andra Långgatan
    { major: true,  pts: [[57.6986, 11.9370], [57.6955, 11.9300], [57.6920, 11.9230], [57.6905, 11.9190], [57.6890, 11.9100]] }, // Karl Johansgatan
    { major: true,  pts: [[57.7040, 11.9692], [57.7066, 11.9683], [57.7098, 11.9690], [57.7118, 11.9690]] }, // Östra Hamngatan
    { major: true,  pts: [[57.7118, 11.9690], [57.7172, 11.9672], [57.7230, 11.9660]] },                 // Hisingsbron
    { major: true,  pts: [[57.7104, 11.9450], [57.7084, 11.9380], [57.7060, 11.9290], [57.7040, 11.9190]] }, // Hisingen, längs kajen
    { major: false, pts: [[57.6976, 11.9550], [57.6983, 11.9620], [57.6986, 11.9680], [57.6995, 11.9740], [57.6990, 11.9800]] }, // Vasagatan
    { major: false, pts: [[57.6993, 11.9605], [57.6996, 11.9568], [57.6998, 11.9535]] },                 // Haga Nygata
    { major: false, pts: [[57.6985, 11.9555], [57.6950, 11.9570], [57.6915, 11.9585]] },                 // Övre Husargatan
    { major: false, pts: [[57.6990, 11.9800], [57.6975, 11.9850], [57.6962, 11.9900]] },                 // Södra vägen
    { major: false, pts: [[57.7040, 11.9525], [57.7028, 11.9450], [57.7008, 11.9370], [57.6988, 11.9290]] }, // Kajen, Masthugget
    { major: false, pts: [[57.7085, 11.9600], [57.7066, 11.9600], [57.7044, 11.9605], [57.7024, 11.9612]] }, // Västra Hamngatan
    { major: false, pts: [[57.7090, 11.9733], [57.7066, 11.9760], [57.7040, 11.9800], [57.7020, 11.9850]] }, // Nils Ericson/Stampgatan
    { major: false, pts: [[57.7100, 11.9420], [57.7130, 11.9500], [57.7160, 11.9580]] }                  // Lindholmsallén
  ],
  labels: [
    { text: "Inom Vallgraven", lat: 57.7056, lon: 11.9640 },
    { text: "Haga",            lat: 57.6976, lon: 11.9590 },
    { text: "Linné",           lat: 57.6930, lon: 11.9470 },
    { text: "Vasastan",        lat: 57.6970, lon: 11.9680 },
    { text: "Avenyn",          lat: 57.6990, lon: 11.9772 },
    { text: "Masthugget",      lat: 57.7010, lon: 11.9430 },
    { text: "Majorna",         lat: 57.6935, lon: 11.9260 },
    { text: "Slottsskogen",    lat: 57.6870, lon: 11.9425, park: true },
    { text: "Lindholmen",      lat: 57.7110, lon: 11.9380 },
    { text: "Eriksberg",       lat: 57.7060, lon: 11.9160 },
    { text: "Hisingen",        lat: 57.7190, lon: 11.9450 },
    { text: "Centralen",       lat: 57.7092, lon: 11.9738, poi: true },
    { text: "Liseberg",        lat: 57.6952, lon: 11.9925, poi: true },
    { text: "Göta älv",        lat: 57.7024, lon: 11.9290, water: true }
  ]
};
