const WCA = {};

WCA.cssVar = function (name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
};

WCA.colors = {
  blue:      WCA.cssVar("--wca-blue"),
  green:     WCA.cssVar("--wca-green"),
  blue100:   WCA.cssVar("--wca-blue-100"),
  blue200:   WCA.cssVar("--wca-blue-200"),
  blue300:   WCA.cssVar("--wca-blue-300"),
  blue500:   WCA.cssVar("--wca-blue-500"),
  blue700:   WCA.cssVar("--wca-blue-700"),
  orange:    WCA.cssVar("--wca-orange"),
  orange100: WCA.cssVar("--wca-orange-100"),
  ink:       WCA.cssVar("--ink"),
  body:      WCA.cssVar("--body"),
  fine:      WCA.cssVar("--fine"),
  muted:     WCA.cssVar("--muted"),
  rule:      WCA.cssVar("--rule"),
  panel:     WCA.cssVar("--panel"),
  noData:    WCA.cssVar("--map-no-data"),
};

WCA.font = WCA.cssVar("--font");

WCA.blueRamp = [WCA.colors.blue100, WCA.colors.blue200, WCA.colors.blue300, WCA.colors.blue500, WCA.colors.blue700];

WCA.db = (function () {
  var v = WCA.cssVar;
  function hue(name, withMid) {
    var full = v("--db-" + name), light = v("--db-" + name + "-light");
    var mid = withMid ? v("--db-" + name + "-mid") : null;
    return {
      full: full, light: light, mid: mid,
      bg: v("--db-" + name + "-bg") || null,
      steps: withMid ? [light, mid, full] : [light, full],
    };
  }
  return {
    title: v("--db-title"),
    titleRule: v("--db-title-rule"),
    panel: v("--db-panel"),
    highlight: v("--db-highlight"),
    highlightStrong: v("--db-highlight-strong"),
    remainder: v("--db-remainder"),
    gapBand: v("--db-gap-band"),
    callout: v("--db-callout"),
    calloutText: v("--db-callout-text"),
    teal: hue("teal", true),
    tealText: v("--db-teal-text"),
    econ: { secure: v("--db-econ-secure"), disadvantaged: v("--db-teal") },
    map: { base: v("--db-map-base"), highlight: v("--db-map-highlight"), state: v("--db-map-state") },
    tiles: { steel: v("--db-tile-steel"), plum: v("--db-tile-plum"), brown: v("--db-tile-brown") },

    family: {
      order: ["married", "father", "mother"],
      labels: { married: "Married couple", father: "Single father", mother: "Single mother" },
      married: hue("married", true),
      father: hue("father", true),
      mother: hue("mother", true),
    },

    race: {
      order: ["asian", "black", "hispanic", "multiracial", "white"],
      labels: { asian: "Asian", black: "Black", hispanic: "Hispanic or Latino",
                multiracial: "Multiracial", white: "White", all: "All" },
      asian: hue("asian"), black: hue("black"), hispanic: hue("hispanic"),
      multiracial: hue("multiracial"), white: hue("white"), all: hue("all"),
    },
  };
})();

WCA.fmt = {
  count: function (n) {
    if (n === null || n === undefined) return "n/a";
    return Number(n).toLocaleString("en-US");
  },

  pct: function (n, decimals) {
    if (n === null || n === undefined) return "n/a";
    if (decimals === undefined) decimals = 1;
    return Number(n).toFixed(decimals) + "%";
  },

  change: function (n, decimals) {
    if (n === null || n === undefined) return "n/a";
    if (decimals === undefined) decimals = 1;
    var sign = n > 0 ? "+" : (n < 0 ? "−" : "");
    return sign + Math.abs(Number(n)).toFixed(decimals) + "%";
  },

  direction: function (n, decimals) {
    if (n === null || n === undefined) return "n/a";
    if (decimals === undefined) decimals = 1;
    if (n === 0) return "unchanged";
    return (n > 0 ? "up " : "down ") + Math.abs(Number(n)).toFixed(decimals) + "%";
  },

  dollars: function (n) {
    if (n === null || n === undefined) return "n/a";
    var whole = Number.isInteger(Number(n));
    return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  },

  byUnit: function (n, unit, decimals) {
    if (unit === "%") return WCA.fmt.pct(n, decimals);
    if (unit === "change") return WCA.fmt.change(n, decimals);
    if (unit === "$") return WCA.fmt.dollars(n);
    return WCA.fmt.count(n);
  },
};

WCA.get = function (object, path) {
  var parts = path.split(".");
  var value = object;
  for (var i = 0; i < parts.length; i++) {
    if (value === null || value === undefined) return undefined;
    value = value[parts[i]];
  }
  return value;
};

WCA.fillNumbers = function (data) {
  var elements = document.querySelectorAll("[data-fill]");
  var missing = [];
  for (var i = 0; i < elements.length; i++) {
    var el = elements[i];
    var path = el.getAttribute("data-fill");
    var value = WCA.get(data, path);
    var format = el.getAttribute("data-format") || "count";
    if (value === undefined || value === null) {
      el.textContent = "—";
      el.classList.add("missing");
      missing.push(path);
      continue;
    }
    el.classList.remove("missing");
    if (format === "raw") el.textContent = value;
    else if (format === "pct") el.textContent = WCA.fmt.pct(value);
    else if (format === "pct0") el.textContent = WCA.fmt.pct(value, 0);
    else if (format === "change") el.textContent = WCA.fmt.change(value);
    else if (format === "change0") el.textContent = WCA.fmt.change(value, 0);
    else if (format === "direction") el.textContent = WCA.fmt.direction(value, 1);
    else if (format === "direction0") el.textContent = WCA.fmt.direction(value, 0);
    else if (format === "dollars") el.textContent = WCA.fmt.dollars(value);
    else el.textContent = WCA.fmt.count(value);
  }
  if (missing.length) console.warn("data-fill paths not in data.json (" + missing.length + "):", missing);
};

WCA.tooltip = {
  element: null,

  init: function () {
    if (WCA.tooltip.element) return;
    var box = document.createElement("div");
    box.className = "tooltip";
    document.body.appendChild(box);
    WCA.tooltip.element = box;
  },

  show: function (html, x, y) {
    WCA.tooltip.init();
    var box = WCA.tooltip.element;
    box.innerHTML = html;
    box.classList.add("show");
    var pad = 14;
    var left = x + pad;
    if (left + box.offsetWidth > window.innerWidth - 8) left = x - pad - box.offsetWidth;
    var top = y + pad;
    if (top + box.offsetHeight > window.innerHeight - 8) top = y - pad - box.offsetHeight;
    box.style.left = left + "px";
    box.style.top = top + "px";
  },

  hide: function () {
    if (WCA.tooltip.element) WCA.tooltip.element.classList.remove("show");
  },
};

WCA.legend = function (container, items) {
  if (typeof container === "string") container = document.querySelector(container);
  var html = "";
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var swatch = item.pattern
      ? '<span class="swatch" style="background:' + item.pattern + '"></span>'
      : '<span class="swatch" style="background:' + item.color + '"></span>';
    html += '<span class="legend-item">' + swatch + item.label + "</span>";
  }
  container.innerHTML = html;
};

WCA.applyChartDefaults = function () {
  var d = Chart.defaults;
  d.font.family = WCA.font;
  d.font.size = 13;
  d.color = WCA.colors.body;
  d.responsive = true;
  d.maintainAspectRatio = false;
  d.animation = false;

  d.plugins.legend.display = false;
  d.plugins.tooltip.backgroundColor = WCA.colors.ink;
  d.plugins.tooltip.titleFont = { family: WCA.font, size: 13, weight: "600" };
  d.plugins.tooltip.bodyFont = { family: WCA.font, size: 13 };
  d.plugins.tooltip.padding = 8;
  d.plugins.tooltip.cornerRadius = 6;
  d.plugins.tooltip.displayColors = false;

  d.scale.grid.color = WCA.colors.panel;
  d.scale.grid.drawTicks = false;
  d.scale.border.display = false;
  d.scale.ticks.color = WCA.colors.fine;
  d.scale.ticks.padding = 6;

  d.elements.bar.borderRadius = 4;
  d.elements.bar.borderSkipped = "start";
  d.elements.line.borderWidth = 2;
  d.elements.line.tension = 0;
  d.elements.point.radius = 4;
  d.elements.point.hoverRadius = 6;
  d.elements.point.hitRadius = 12;
};

WCA.plugins = {};

WCA.plugins.valueLabels = {
  id: "valueLabels",
  afterDatasetsDraw: function (chart, args, options) {
    if (!options || !options.datasets) return;
    var ctx = chart.ctx;
    var horizontal = chart.options.indexAxis === "y";
    ctx.save();
    ctx.font = "600 13px " + WCA.font;
    ctx.fillStyle = WCA.colors.ink;
    options.datasets.forEach(function (datasetIndex) {
      var meta = chart.getDatasetMeta(datasetIndex);
      var values = chart.data.datasets[datasetIndex].data;
      meta.data.forEach(function (bar, i) {
        var value = values[i];
        if (value === null || value === undefined) return;
        var text = options.format ? options.format(value) : String(value);
        if (horizontal) {
          ctx.textAlign = "left"; ctx.textBaseline = "middle";
          ctx.fillText(text, bar.x + 6, bar.y);
        } else {
          ctx.textAlign = "center"; ctx.textBaseline = "bottom";
          ctx.fillText(text, bar.x, bar.y - 4);
        }
      });
    });
    ctx.restore();
  },
};

WCA.plugins.pointNotes = {
  id: "pointNotes",
  afterDatasetsDraw: function (chart, args, options) {
    if (!options || !options.notes) return;
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = "600 12px " + WCA.font;
    ctx.fillStyle = WCA.colors.ink;
    ctx.textAlign = "center";
    options.notes.forEach(function (note) {
      var meta = chart.getDatasetMeta(note.dataset || 0);
      var point = meta.data[note.index];
      if (!point) return;
      var x = Math.min(Math.max(point.x, chart.chartArea.left + 28), chart.chartArea.right - 28);
      if (note.place === "below") { ctx.textBaseline = "top";    ctx.fillText(note.text, x, point.y + 8); }
      else                        { ctx.textBaseline = "bottom"; ctx.fillText(note.text, x, point.y - 8); }
    });
    ctx.restore();
  },
};

WCA.plugins.benchmark = {
  id: "benchmark",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || o.value === undefined) return;
    var horizontal = chart.options.indexAxis === "y";
    var scale = horizontal ? chart.scales.x : chart.scales.y;
    var pos = scale.getPixelForValue(o.value), area = chart.chartArea, ctx = chart.ctx;
    ctx.save();
    ctx.strokeStyle = o.color || WCA.db.callout;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    if (horizontal) { ctx.moveTo(pos, area.top); ctx.lineTo(pos, area.bottom); }
    else            { ctx.moveTo(area.left, pos); ctx.lineTo(area.right, pos); }
    ctx.stroke();
    ctx.setLineDash([]);
    if (o.label) {
      ctx.font = "600 13px " + WCA.font;
      ctx.fillStyle = o.textColor || WCA.db.calloutText;
      ctx.textAlign = horizontal ? "center" : "right";
      ctx.textBaseline = "bottom";
      if (horizontal) ctx.fillText(o.label, pos, area.top - 4);
      else            ctx.fillText(o.label, area.right, pos - 4);
    }
    ctx.restore();
  },
};

WCA.plugins.endLabels = {
  id: "endLabels",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || (!o.first && !o.last)) return;
    var ctx = chart.ctx, ink = WCA.colors.ink, inkFor = o.inkFor || [], gap = 16;
    function collect(which) {
      var items = [];
      chart.data.datasets.forEach(function (ds, di) {
        var meta = chart.getDatasetMeta(di);
        if (meta.hidden) return;
        var i = which === "first" ? 0 : meta.data.length - 1, pt = meta.data[i], v = ds.data[i];
        if (!pt || v === null || v === undefined) return;
        items.push({ x: pt.x, y: pt.y, text: o.format ? o.format(v) : String(v),
                     color: (o.colors && o.colors[di]) || (inkFor.indexOf(ds.borderColor) >= 0 ? ink : ds.borderColor) });
      });
      items.sort(function (a, b) { return a.y - b.y; });
      for (var k = 1; k < items.length; k++) {
        if (items[k].y - items[k - 1].y < gap) items[k].y = items[k - 1].y + gap;
      }
      return items;
    }
    ctx.save();
    ctx.font = "600 14px " + WCA.font;
    ctx.textBaseline = "middle";
    ["first", "last"].forEach(function (which) {
      if (!o[which]) return;
      collect(which).forEach(function (it) {
        ctx.fillStyle = it.color;
        ctx.textAlign = "left";
        ctx.fillText(it.text, it.x + 10, it.y);
      });
    });
    ctx.restore();
  },
};

WCA.plugins.pointValues = {
  id: "pointValues",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.place) return;
    var ctx = chart.ctx, ink = WCA.colors.ink, inkFor = o.inkFor || [];
    ctx.save();
    ctx.font = "600 15px " + WCA.font;
    ctx.textAlign = "center";
    chart.data.datasets.forEach(function (ds, di) {
      var meta = chart.getDatasetMeta(di), below = o.place[di] === "below";
      if (meta.hidden) return;
      ctx.fillStyle = (o.colors && o.colors[di]) || (inkFor.indexOf(ds.borderColor) >= 0 ? ink : ds.borderColor);
      ctx.textBaseline = below ? "top" : "bottom";
      meta.data.forEach(function (pt, i) {
        var v = ds.data[i];
        if (v === null || v === undefined) return;
        var r = (ds.pointRadius || 4) + 6;
        ctx.fillText(o.format ? o.format(v) : String(v), pt.x, below ? pt.y + r : pt.y - r);
      });
    });
    ctx.restore();
  },
};

WCA.plugins.gapCallouts = {
  id: "gapCallouts",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || typeof o.text !== "function") return;
    var ctx = chart.ctx, a = chart.getDatasetMeta(o.top), b = chart.getDatasetMeta(o.bottom);
    var va = chart.data.datasets[o.top].data, vb = chart.data.datasets[o.bottom].data;
    ctx.save();
    ctx.font = "600 14px " + WCA.font;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    a.data.forEach(function (pa, i) {
      var pb = b.data[i];
      if (!pb || va[i] == null || vb[i] == null) return;
      var lines = o.text(Math.abs(va[i] - vb[i]));
      var w = Math.max.apply(null, lines.map(function (t) { return ctx.measureText(t).width; })) + 20;
      var h = lines.length * 18 + 12, x = pa.x, y = (pa.y + pb.y) / 2;
      ctx.fillStyle = WCA.db.callout;
      ctx.fillRect(x - w / 2, y - h / 2, w, h);
      ctx.fillStyle = "#FFFFFF";
      lines.forEach(function (t, k) { ctx.fillText(t, x, y - h / 2 + 15 + k * 18); });
    });
    ctx.restore();
  },
};

var DATA_FILE = "data/data.json";

var TAB_IDS = ["chapter-1", "chapter-2", "chapter-3", "chapter-4", "map"];
var DEFAULT_TAB = "chapter-1";

var PDF_URL = "https://wca4kids.org/wp-content/uploads/2026/10/WCA-Data-Bulletin-2026.pdf";
var PDF_PAGE_OFFSET = { 1: 4, 2: 20, 3: 37, 4: 55 };

var CHAPTER_CHARTS = {
  "chapter-1": [drawPopulation, drawRaceEthnicity, drawBirthsAndYoungChildren, drawIncomeByFamilyType, drawFamilyComposition,
                drawPovertyByRace, drawRentAndChildCare, drawCostOfLiving, drawInflation, drawSignsOfDistress,
                drawHomelessChildren, drawCreditCardDebt],
  "chapter-2": [drawInfantCareCost, drawInfantCareShare, drawTaxCredits, drawProgramComparison, drawIncomeLimits,
                drawThirdGrade, drawProgramsBeforeKindergarten, drawHeadStart, drawEarlyInterventionExits,
                drawTherapists, drawPreschoolExits, drawUniversalPreK],
  "chapter-3": [drawFourCommunities, drawHomelessRate, drawLivingSituations, drawHomelessByRace, drawGraduationAndCities,
                drawAbuseFindings, drawDomesticViolence, drawFosterCare, drawSelfHarm, drawWeightAndDisadvantage,
                drawScoresByDistrict, drawTestGap, drawChronicAbsence, drawSuspensions],
  "chapter-4": [drawYouthUnemployment, drawUnemploymentByGender, drawMinimumWageAndRent, drawEducationalAttainment,
                drawCommunityCollege, drawYoungAdultsAndJustice, drawDisconnectedYouth],
  "map": [drawCommunityMap],
};

var UNDER_5_MIDDLE_YEAR = 2016;
var UNDER_5_WORDS = "Children Under 5";

var COMPOSITION_FIRST_VIEW = "full";
var COMPOSITION_STATUS = {
  full: "Both charts show every family type for every group.",
  all: "Both charts show all races together, as one tall bar each.",
  type: "Both charts show {type} only, with the groups ordered from the smallest share to the largest.",
};

var RING_WORDS = {
  left: "Amount left to live on:",
  short: "Over budget each month:",
  rent: "Rent",
  care: "Child Care",
  standIn: "earliest available",
  parts: ["Infant child care", "Rent", "Left to live on"],
};

var FOOD_BAR_NAMES = { food: "Food Insecure Population", poverty: "Poverty Population" };
var PREMIUM_LINE_NAMES = { ny: "New York", us: "USA" };

var INCOME_LIMIT_NAMES = { ccap: "CCAP income limit", works: "Upper limit for Westchester Works" };
var INCOME_LIMIT_SENTENCE = "Household of {size}: CCAP up to {ccap} a year, Westchester Works up to {works}. " +
                            "The window between the two limits is {window}.";

var OUTCOME_SCALE = { min: 30, max: 60, step: 5 };

var INFANT_CARE_MIDDLE_YEARS = [2012, 2015, 2018, 2020, 2022, 2024];

var GEOGRAPHY_FILE = "data/Geography.json";
var MAP_NAME_SPOTS = {
  "map-four-places": {
    white_plains: { x: 0.68, y: 0.745, side: "right" },
    new_rochelle: { x: 0.60, y: 0.965, side: "right" },
    yonkers:      { x: 0.13, y: 1.03, side: "below" },
    mount_vernon: { x: 0.43, y: 1.085, side: "below" },
  },
  "map-homeless-cities": {
    white_plains: { x: 0.68, y: 0.745, side: "right" },
    new_rochelle: { x: 0.60, y: 0.965, side: "right" },
    yonkers:      { x: 0.10, y: 1.02, side: "below" },
    mount_vernon: { x: 0.45, y: 1.12, side: "below" },
  },
};
var MAP_ROOM_UNDER = { "map-four-places": 0.17, "map-homeless-cities": 0.25 };

var PANDEMIC_YEARS = [2020, 2023];
var MORATORIUM_YEAR = 2022;

var GRADUATION_SCALE_STEPS = [0, 25, 50, 75, 100];

var ABUSE_CIRCLE = { most: 196, least: 188 };

var SELF_HARM_STEP = 50;

var SCATTER_KEY_ON_CHART_FROM = 720;

var SCATTER_NAME_SIDES = {
  "Hendrick Hudson": "left", "Greenburgh": "left", "New Rochelle": "left", "Bedford": "left", "Valhalla": "left",
  "Mount Pleasant": "left", "North Salem": "left", "Somers": "left", "Ardsley": "left", "Pleasantville": "left",
  "Hastings-on-Hudson": "left", "Croton-Harmon": "right", "Harrison": "right", "Dobbs Ferry": "right",
  "Byram Hills": "right", "Rye Neck": "right", "Pelham": "right", "Irvington": "right", "Bronxville": "right",
};
var SCATTER_NAME_SPOTS = {
  "Somers":             { side: "above" },
  "Croton-Harmon":      { side: "right", dy: -17 },
  "Pleasantville":      { side: "left", dy: 3 },
  "Dobbs Ferry":        { side: "below", dx: 8 },
  "Byram Hills":        { side: "above" },
  "Hastings-on-Hudson": { side: "below", lines: ["Hastings-", "on-Hudson"] },
  "Pelham":             { side: "above" },
  "Irvington":          { side: "below", dx: 16 },
};

var GAP_MEASURE_NAMES = { math: ["Grades 3 to 8", "Math"], regents: ["Regents", "Exams"], ap: ["AP Exams", "Scoring 3 or higher"] };

var ABSENCE_STEP = 10;

var SUSPENSION_RACE_STEP = 2;
var SUSPENSION_DISTRICT_SCALE = 15;
var SUSPENSION_DISTRICT_STEP = 5;

var JOBLESS_STEP = 5;

var EARNINGS_VIEW_NAMES = ["The Bulletin's three age groups", "Every age group"];
var EARNINGS_STEP = 2000;

var COLLEGE_SCALE = { max: 15000, step: 5000 };
var COLLEGE_VIEW_WORD = "Since";

var JUSTICE_BAR_NAMES = {
  adults: "Percentage of Westchester Population in the 18-24 Age Group",
  arrests: "Percentage of Westchester Arrestees in the Ages 18-24 Age Group",
  young_people: "Percentage of Westchester Population, Ages 18-24 who are Black or Hispanic",
  custody: "Percentage of incarcerated 18- to 24-year-olds from Westchester Cases who are Black or Hispanic",
};
var JUSTICE_SCALES = { adults: { step: 5 }, custody: { max: 100, step: 25 } };

var DISCONNECTED_VIEWS = [
  { name: "By race and ethnicity", title: "by race and ethnicity" },
  { name: "By age", title: "by age" },
];
var DISCONNECTED_STEP = 5;
var CMAP_WIDTH = 560;
var CMAP_MOST_PLACES = 4;
var CMAP_FADE = 0.62;
var CMAP_QUIET = 0.55;
var CMAP_TREND_MAP = false;
var CMAP_ZOOM = true;
var CMAP_ZOOM_LEAST = 0.3;
var CMAP_LEADER_IN = 7;
var CMAP_NAME_ROOM = 150;
var CMAP_NAME_LETTERS = 18;
var CMAP_ENDS_UP_TO = 0;
var CMAP_BAR_NAME_PX = 16;
var CMAP_GROUP_LETTERS = 40;
var CMAP_NARROW_PX = 430;
var CMAP_GROUP_LETTERS_NARROW = 16;
var CMAP_VALUES_UP_TO = 30;
var CMAP_GROUP_SHARE = 0.72;
var CMAP_GROUP_ROW_PX = 32;
var CMAP_GROUP_AXIS_PX = 58;
var CMAP_GROUP_BAR_PX = 44;
var CMAP_MOVE_MS = 450;
var CMAP_TAP_MS = 4500;
var CMAP_TOO_WIDE_PTS = 100;
var CMAP_HEIGHT = { least: 440, most: 720 };
var CMAP_FOOT_PX = 10;
var CMAP_LINE_COLORS = {
  infant_care_share: { mother: "--db-mother", father: "--db-father", married: "--db-married", all: "--db-all" },
  early_intervention: { social: "--db-outcome-social", knowledge: "--db-outcome-knowledge", behavior: "--db-outcome-behavior" },
  homeless_children: { nysed: "--wca-blue", hud: "--db-teal" },
  domestic_violence_reports: { all: "--db-all", partner: "--db-partner", family: "--db-family" },
};
var CMAP_WORDS = {
  measure: "Measure",
  countywide: "County-wide trends (no map)",
  filter: "Filter",
  addFilter: "+ Add a filter",
  line: "Line",
  everyLine: "All",
  mapBy: "Map by",
  year: "Year",
  compare: "Compare places",
  compareNone: "+ Compare places",
  compareMore: "Add or remove…",
  compareFull: "4 of 4 picked",
  compareRemove: "Remove",
  compareClear: "Remove all",
  zoomGroup: "Map",
  zoomIn: "Zoom in on these places",
  zoomOut: "Show the whole county",
  chart: "Chart",
  views: { time: "Over time", places: "All places", groups: "By group" },
  keyOnly: "Show only {name}",
  keyEvery: "Show all places again",
  keyAdd: "Add {name} to the chart",
  keyRemove: "Remove {name} from the chart",
  groupsBack: "← All groups",
  groupsEvery: "Show all groups again",
  noNumber: "No number",
  fiveYears: "Five-year period",
  schoolYears: "School year",
  years: "Year",
  full: "Four places at a time. Remove one to add another.",
  range: "Likely between {low} and {high}",
  rangeAll: "Too few people surveyed here to say",
  tooFew: "Too few to report",
  none: "No number for {year}",
  orMore: "Reported only as this amount “or more”",
  atLeast: "At least this many: small counts are hidden",
  noteRange: "Census survey numbers are estimates: point at one to see its likely range.",
  noteEstimate: "“est.” is WCA’s estimate for the part of a town outside its villages.",
  band: "The pale band is the highlighted line’s likely range.",
  noteTownWide: "“town-wide” is the whole town’s figure, villages included.",
  plainMap: "One number for the whole county, so the map stays plain.",
  noCounty: "No number for the county as a whole",
  noChart: "Nothing to chart for this choice.",
  about: "About this measure",
  cite: "Citation",
  copied: "Copied",
  notCopied: "Could not copy",
};
var CMAP_CITATION = "Westchester Children’s Association. Children By the Numbers 2026: Community Map & Data Explorer. {view}. Data: {source}. Accessed {date}. {link}";
var CMAP_CREDIT = "Westchester Children’s Association · Children By the Numbers 2026 · Community Map & Data Explorer";

var DISCONNECTED_NARROW_NAMES = { "Multiracial": ["Multi-", "racial"], "White Non-Hispanic": ["White", "Non-", "Hispanic"] };

var page = { data: null, drawn: {} };

fetch(DATA_FILE)
  .then(function (r) { if (!r.ok) throw new Error(DATA_FILE + " not found"); return r.json(); })
  .then(function (data) {
    page.data = data;
    WCA.applyChartDefaults();
    useHoverBox();
    useChartLines();
    WCA.fillNumbers(data);
    linkPdfPages();
    initTabs();
  })
  .catch(function (error) {
    document.querySelector(".page-header").insertAdjacentHTML("beforeend",
      '<p class="fine">Couldn\'t load the data (' + error.message + '). ' +
      'This page has to be opened through a web server, not straight from a folder.</p>');
    console.error(error);
  });

function initTabs() {
  var tabs = document.querySelectorAll(".chapter-nav .tab");
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { openTab(tab.getAttribute("aria-controls"), true); });
    tab.addEventListener("keydown", function (e) {
      var step = e.key === "ArrowRight" ? 1 : (e.key === "ArrowLeft" ? -1 : 0);
      if (!step) return;
      e.preventDefault();
      var next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      openTab(next.getAttribute("aria-controls"), true);
    });
  });

  window.addEventListener("hashchange", revealHash);
  revealHash();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(revealHash);
}

function showTab(id) {
  if (TAB_IDS.indexOf(id) < 0) id = DEFAULT_TAB;
  TAB_IDS.forEach(function (tabId) {
    var panel = document.getElementById(tabId);
    var tab = document.querySelector('.tab[aria-controls="' + tabId + '"]');
    var on = tabId === id;
    if (panel) panel.hidden = !on;
    if (tab) { tab.setAttribute("aria-selected", on ? "true" : "false"); tab.tabIndex = on ? 0 : -1; }
  });
  drawTabCharts(id);
  return id;
}

function openTab(id, fromClick) {
  showTab(id);
  if (location.hash.split("?")[0] !== "#" + id) history.replaceState(null, "", id === "map" && cmap.link ? cmap.link : "#" + id);
  if (id === "map") { landOnMap(); return; }
  if (fromClick) {
    var nav = document.querySelector(".chapter-nav");
    var top = nav.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: "auto" });
  }
}

function revealHash() {
  var id = decodeURIComponent(location.hash.replace("#", "")).split("?")[0];
  if (!id) { showTab(DEFAULT_TAB); return; }
  if (TAB_IDS.indexOf(id) >= 0) { showTab(id); if (id === "map") landOnMap(); return; }
  var target = document.getElementById(id);
  var panel = target ? target.closest(".chapter") : null;
  if (panel) {
    showTab(panel.id);
    target.scrollIntoView({ block: "start" });
  }
}

function drawTabCharts(id) {
  if (page.drawn[id] || !page.data) return;
  page.drawn[id] = true;
  (CHAPTER_CHARTS[id] || []).forEach(function (draw) {
    try { draw(page.data); } catch (error) { console.error("Could not draw " + draw.name + ":", error); }
  });
}

function linkPdfPages() {
  if (!PDF_URL) return;
  document.querySelectorAll(".page-tag[data-page]").forEach(function (tag) {
    var parts = tag.getAttribute("data-page").split(".");
    var pdfPage = (PDF_PAGE_OFFSET[parts[0]] || 0) + Number(parts[1]);
    var link = document.createElement("a");
    link.className = tag.className;
    link.href = PDF_URL + "#page=" + pdfPage;
    link.target = "_blank"; link.rel = "noopener";
    link.textContent = tag.textContent;
    tag.replaceWith(link);
  });
}

function drawPopulation(data) {
  var chart = data.charts.s1_3_population;
  var young = chart.children_and_youth, low = chart.low_income, older = chart.older_residents;
  var row = document.getElementById("pie-population");
  var pie = row.querySelector(".pie");

  var sweep = young.share_pct / 100 * 360;
  var from = 80 - sweep / 2, to = from + sweep;
  var lowFrom = to - sweep * low.share_pct / 100;
  var HOLE = 31;

  function point(angle, r) {
    var a = angle * Math.PI / 180;
    return (r * Math.sin(a)).toFixed(2) + " " + (-r * Math.cos(a)).toFixed(2);
  }
  function piece(a0, a1) {
    var large = a1 - a0 > 180 ? 1 : 0;
    return "M" + point(a0, 100) + "A100 100 0 " + large + " 1 " + point(a1, 100) +
           "L" + point(a1, HOLE) + "A" + HOLE + " " + HOLE + " 0 " + large + " 0 " + point(a0, HOLE) + "Z";
  }

  pie.insertAdjacentHTML("afterbegin",
    '<svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">' +
    '<defs><pattern id="pie-stripes" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-15)">' +
    '<rect width="1.1" height="4.6" fill="' + SURFACE + '"/></pattern></defs>' +
    '<path class="pie-slice older" d="' + piece(to, from + 360) + '"/>' +
    '<path class="pie-slice young" d="' + piece(from, to) + '"/>' +
    '<path class="pie-slice low" d="' + piece(lowFrom, to) + '" fill="url(#pie-stripes)"/></svg>');

  pie.querySelector(".young").tip = "<strong>" + plainText(young.label) + "</strong><br>" +
    WCA.fmt.pct(young.share_pct) + " of all residents<br>" + WCA.fmt.count(young.people) + " people";
  pie.querySelector(".low").tip = "<strong>" + plainText(low.label) + "</strong><br>" +
    WCA.fmt.pct(low.share_pct) + " of children and youth<br>" +
    WCA.fmt.count(low.people) + " of the " + WCA.fmt.count(low.of) + " whose income was measured<br>" + plainText(capitalize(low.means));
  pie.querySelector(".older").tip = "<strong>" + plainText(older.label) + "</strong><br>" +
    WCA.fmt.pct(older.share_pct) + " of all residents<br>" + WCA.fmt.count(older.people) + " people";
  hoverTips(pie);

  function label(name, angle, r) {
    var a = angle * Math.PI / 180, words = pie.querySelector('.pie-label[data-slice="' + name + '"]');
    words.style.left = (50 + r * Math.sin(a) / 2) + "%";
    words.style.top = (50 - r * Math.cos(a) / 2) + "%";
  }
  label("young", Math.min(Math.max(55, from + 24), lowFrom - 24), 68);
  label("older", 312, 59);

  var pieces = { young: [from, lowFrom], low: [lowFrom, to] };
  var lines = row.querySelector(".pie-lines");
  function joinBoxes() {
    var frame = row.getBoundingClientRect(), disc = pie.getBoundingClientRect();
    var beside = disc.width > 0 && row.querySelector(".pie-notes").getBoundingClientRect().left >= disc.right;
    row.classList.toggle("stacked", !beside);
    var html = "";
    if (beside) {
      var cx = disc.left - frame.left + disc.width / 2, cy = disc.top - frame.top + disc.height / 2, R = disc.width / 2;
      row.querySelectorAll(".note-box[data-slice]").forEach(function (box) {
        var span = pieces[box.getAttribute("data-slice")], b = box.getBoundingClientRect();
        var top = b.top - frame.top, bottom = b.bottom - frame.top;
        var inset = Math.min(4, (span[1] - span[0]) / 4);
        function edgeHeight(angle) { return cy - R * Math.cos(angle * Math.PI / 180); }
        var y1 = Math.min(Math.max((top + bottom) / 2, edgeHeight(span[0] + inset)), edgeHeight(span[1] - inset));
        var x1 = cx + Math.sqrt(Math.max(R * R - (y1 - cy) * (y1 - cy), 0)) - 1;
        var y2 = Math.min(Math.max(y1, top + 10), bottom - 10);
        html += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + (b.left - frame.left).toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
      });
    }
    lines.innerHTML = html;
  }
  joinBoxes();
  whenLayoutChanges(joinBoxes, row);

  describe(pie, chart.title + ". " + young.label + ": " + WCA.fmt.count(young.people) + ", " + WCA.fmt.pct(young.share_pct) +
    " of " + WCA.fmt.count(chart.residents) + " residents. Of them, " + WCA.fmt.pct(low.share_pct) + " are low income.");
}

function drawRaceEthnicity(data) {
  var chart = data.charts.s1_4_race_ethnicity;
  var race = WCA.db.race;
  var canvas = document.getElementById("chart-race");
  var last = chart.years.length - 1;
  var highest = Math.max.apply(null, chart.groups.map(function (g) { return Math.max.apply(null, g.shares); }));

  function share(datasetIndex, index) { return WCA.fmt.pct(chart.groups[index].shares[datasetIndex]); }

  new Chart(canvas, {
    type: "bar",
    data: {
      labels: chart.groups.map(function (g) { return g.label; }),
      datasets: chart.years.map(function (year, y) {
        return {
          label: String(year),
          data: chart.groups.map(function (g) { return g.shares[y]; }),
          backgroundColor: chart.groups.map(function (g) { return race[g.key].steps[y]; }),
        };
      }),
    },
    options: {
      datasets: { bar: { barPercentage: 0.94, categoryPercentage: 0.74, maxBarThickness: 50 } },
      layout: { padding: { top: 20 } },
      scales: {
        x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0,
             font: function (context) { return { size: context.chart.width < 520 ? 11 : 13 }; },
             callback: function (value) { return wrap(this.getLabelForValue(value), this.chart.width < 520 ? 9 : 16); } } },
        y: { beginAtZero: true, max: roundStep(highest), ticks: { callback: pctTick, maxTicksLimit: 6 } },
      },
      plugins: {
        barNotes: { text: share, narrow: 520, narrowText: function (d, i) { return d === last ? share(d, i) : null; } },
        seriesNamesInBars: { on: true },
        tooltip: { callbacks: {
          title: function (items) { return chart.groups[items[0].dataIndex].label; },
          label: function (item) {
            var group = chart.groups[item.dataIndex], y = item.datasetIndex;
            return [chart.years[y] + ": " + WCA.fmt.pct(group.shares[y]),
                    WCA.fmt.count(group.people[y]) + " of " + WCA.fmt.count(chart.residents_0_24[y]) + " residents ages 0 to 24"];
          },
        } },
      },
    },
    plugins: [barNotes, seriesNamesInBars],
  });

  describe(canvas, chart.title + ". " + chart.groups.map(function (g) {
    return g.label + ": " + chart.years.map(function (year, y) { return WCA.fmt.pct(g.shares[y]) + " in " + year; }).join(", ");
  }).join("; ") + ".");
}

function drawBirthsAndYoungChildren(data) {
  var chart = data.charts.s1_5_births_and_young_children;
  var births = chart.births, children = chart.under_5;

  var counts = births.values.map(function (value) { return Math.ceil(value / births.per_figure); });
  var html = "";
  births.years.forEach(function (year, i) {
    var worth = births.values[i] / births.per_figure;
    html += '<div class="picto-row"><div><span class="picto-year">' + year + '</span>' +
            '<span class="picto-value">' + WCA.fmt.count(births.values[i]) + '</span></div><div class="picto-figures">';
    for (var k = 0; k < counts[i]; k++) {
      var filled = Math.max(0, Math.min(1, worth - k));
      html += '<span class="picto-figure" style="--filled:' + Math.round(filled * 100) + '%"></span>';
    }
    html += "</div></div>";
  });
  var picture = document.getElementById("pictogram-births");
  picture.style.setProperty("--count", Math.max.apply(null, counts));
  picture.innerHTML = html;
  describe(picture, "Babies born to Westchester residents: " + births.years.map(function (year, i) {
    return WCA.fmt.count(births.values[i]) + " in " + year;
  }).join(", ") + ".");

  var canvas = document.getElementById("chart-under-5");
  var points = [];
  children.years.forEach(function (year, i) {
    var wanted = i === 0 || i === children.years.length - 1 || year === UNDER_5_MIDDLE_YEAR;
    if (wanted && children.values[i] !== null) points.push({ x: year, y: children.values[i] });
  });
  var years = points.map(function (p) { return p.x; }), values = points.map(function (p) { return p.y; });
  var STEP = 5000;
  var low = Math.floor(Math.min.apply(null, values) / STEP) * STEP - STEP;
  var high = Math.ceil(Math.max.apply(null, values) / STEP) * STEP + STEP;
  var span = years[years.length - 1] - years[0];
  var color = WCA.cssVar("--db-under-5");

  var series = lineSeries(UNDER_5_WORDS, points, color);
  series.borderWidth = 4;
  series.pointRadius = 6;
  series.pointHoverRadius = 7;

  new Chart(canvas, {
    type: "line",
    data: { datasets: [series] },
    options: {
      interaction: { mode: "nearest", axis: "x", intersect: false },
      layout: { padding: { top: 4, right: 6 } },
      scales: {
        x: { type: "linear", min: years[0] - span * 0.1, max: years[years.length - 1] + span * 0.07,
             grid: { display: false },
             afterBuildTicks: function (axis) { axis.ticks = years.map(function (year) { return { value: year }; }); },
             ticks: { maxRotation: 0, autoSkip: false, font: { size: 14 }, callback: function (value) { return String(value); } } },
        y: { min: low, max: high, ticks: { stepSize: STEP, font: { size: 14 }, callback: function (value) { return WCA.fmt.count(value); } } },
      },
      plugins: {
        pointWords: { size: 14, notes: points.map(function (p, i) {
          return { index: i, lines: [WCA.fmt.count(p.y)].concat(i === 0 ? wrap(UNDER_5_WORDS, 9) : []) };
        }) },
        tooltip: { callbacks: {
          title: function (items) { return UNDER_5_WORDS + ", " + items[0].parsed.x; },
          label: function (item) { return WCA.fmt.count(item.parsed.y); },
        } },
      },
    },
    plugins: [pointWords, hoverLine],
  });
  describe(canvas, "Children under 5 in Westchester County: " + points.map(function (p) {
    return WCA.fmt.count(p.y) + " in " + p.x;
  }).join(", ") + ".");
}

function drawIncomeByFamilyType(data) {
  var chart = data.charts.s1_7_income_by_family_type;
  var box = document.getElementById("chart-income");
  var last = chart.years.length - 1;

  var amounts = chart.budgets.map(function (b) { return b.amount; });
  chart.families.forEach(function (family) { amounts = amounts.concat(family.values); });
  var top = niceCeiling(Math.max.apply(null, amounts));
  function place(amount) { return (amount / top * 100).toFixed(2) + "%"; }

  chart.families.forEach(function (family, f) {
    var plot = box.querySelector('.fb-row[data-family="' + family.key + '"] .fb-plot');
    var steps = WCA.db.family[family.key].steps;
    var html = "";
    family.values.forEach(function (value, y) {
      html += '<div class="fb-bar' + (y === last ? " latest" : "") + '" style="width:' + place(value) + ";background:" + steps[y] + '">' +
              (f === 0 ? '<span class="fb-year">' + chart.years[y] + '</span>' : "") +
              '<span class="fb-value">' + WCA.fmt.dollars(value) + "</span></div>";
    });
    chart.budgets.forEach(function (budget) {
      if (budget.families.indexOf(family.key) >= 0) html += '<div class="fb-benchmark" style="--at:' + place(budget.amount) + '"></div>';
    });
    plot.innerHTML = html;
    plot.querySelectorAll(".fb-bar").forEach(function (bar, y) {
      bar.tip = "<strong>" + plainText(family.label) + ", " + chart.years[y] + "</strong><br>" + WCA.fmt.dollars(family.values[y]) + " median family income";
    });
  });

  box.querySelectorAll(".fb-callout").forEach(function (callout) {
    var budget = chart.budgets[Number(callout.getAttribute("data-budget"))];
    if (budget) callout.style.setProperty("--at", place(budget.amount));
  });

  var axis = "", lines = "";
  for (var step = 0; step <= 5; step++) {
    axis += '<span style="left:' + (step * 20) + '%">' + WCA.fmt.dollars(top / 5 * step) + "</span>";
    lines += '<span style="left:' + (step * 20) + '%"></span>';
  }
  box.querySelector(".fb-axis").innerHTML = axis;
  box.querySelector(".fb-grid").innerHTML = lines;

  function placeValues() {
    box.querySelectorAll(".fb-bar").forEach(function (bar) {
      bar.classList.remove("value-outside", "no-year");
      var year = bar.querySelector(".fb-year"), value = bar.querySelector(".fb-value");
      var width = bar.clientWidth;
      if (year && width < year.offsetWidth + value.offsetWidth + 10) bar.classList.add("no-year");
      if (width < value.offsetWidth + 2) bar.classList.add("value-outside");
    });
  }
  placeValues();
  whenLayoutChanges(placeValues, box);
  hoverTips(box);

  describe(box, chart.title + ". " + chart.families.map(function (family) {
    return family.label + ": " + family.values.map(function (value, y) { return WCA.fmt.dollars(value) + " in " + chart.years[y]; }).join(", ");
  }).join("; ") + ". ALICE Household Survival Budgets: " + chart.budgets.map(function (b) { return WCA.fmt.dollars(b.amount); }).join(" and ") + ".");
}

function drawFamilyComposition(data) {
  var chart = data.charts.s1_8_family_composition;
  var types = chart.family_types.map(function (type) { return type.key; });
  var switcher = document.getElementById("composition-views");
  var buttons = Array.prototype.slice.call(switcher.querySelectorAll("button[data-view]"));
  var status = document.getElementById("composition-status");
  var STEP_MS = 320;

  var words = {};
  buttons.forEach(function (button) { words[button.getAttribute("data-view")] = button.textContent.trim(); });

  function panel(id, part, description) {
    var box = document.getElementById(id);
    var html = "", spoken = [];
    chart.order.forEach(function (key) {
      var group = chart.groups[key];
      var name = group.label + (group.release === "5-year" ? "*" : "");
      var sum = types.reduce(function (total, type) { return total + group[part][type].share; }, 0);
      html += '<div class="sb-row' + (key === "all" ? " apart" : "") + '" data-group="' + key + '"><div class="sb-label">' + plainText(name) + '</div><div class="sb-bar">';
      types.forEach(function (type) {
        var width = (group[part][type].share / sum * 100).toFixed(3);
        html += '<div class="sb-part ' + type + '" data-group="' + key + '" data-type="' + type + '" data-width="' + width + '" style="width:' + width + '%">' +
                '<span class="sb-value">' + WCA.fmt.pct(group[part][type].share) + '</span>' +
                '<span class="sb-name">' + plainText(words[type] || "") + "</span></div>";
      });
      html += '<span class="sb-out"></span></div></div>';
      spoken.push(name + ": " + chart.family_types.map(function (type) { return type.label + " " + WCA.fmt.pct(group[part][type.key].share); }).join(", "));
    });
    box.innerHTML = html;
    box.querySelectorAll(".sb-part").forEach(function (el) {
      var group = chart.groups[el.getAttribute("data-group")], type = el.getAttribute("data-type");
      var piece = group[part][type];
      var label = chart.family_types.filter(function (t) { return t.key === type; })[0].label;
      el.tip = "<strong>" + plainText(group.label + " · " + label) + "</strong><br>" +
               WCA.fmt.pct(piece.share) + " of families with children " + description +
               (piece.margin === null ? "" : " (± " + piece.margin.toFixed(1) + " points)") + "<br>" +
               WCA.fmt.count(piece.families) + " of " + WCA.fmt.count(group[part].families) + " families · " +
               plainText(group.period) + (group.release === "5-year" ? " five-year estimate" : " one-year estimate");
    });
    hoverTips(box);
    describe(box, "Families with children " + description + ", by family type. " + spoken.join("; ") + ".");
    return { box: box, part: part };
  }

  var panels = [panel("chart-composition-above", "at_or_above", "at or above the poverty level"),
                panel("chart-composition-below", "below", "below the poverty level")];

  document.getElementById("note-composition-five-year").hidden = !chart.five_year_period;

  var state = { type: null, sorted: null, tall: false };
  var view = "full";
  var timer = null;

  function render() {
    panels.forEach(function (p) {
      p.box.classList.toggle("view-all", state.tall);
      var keys = chart.order.filter(function (key) { return key !== "all"; });
      if (state.sorted) keys.sort(function (a, b) {
        return chart.groups[a][p.part][state.sorted].share - chart.groups[b][p.part][state.sorted].share;
      });
      keys.forEach(function (key, i) {
        p.box.querySelector('.sb-row[data-group="' + key + '"]').style.setProperty("--slot", i + 1);
      });
      p.box.querySelectorAll(".sb-part").forEach(function (el) {
        var shown = !state.type || el.getAttribute("data-type") === state.type;
        el.style.width = shown ? el.getAttribute("data-width") + "%" : "0%";
        el.classList.toggle("gone", !shown);
      });
    });
    fitLabels();
  }

  function fitLabels() {
    panels.forEach(function (p) {
      p.box.querySelectorAll(".sb-row").forEach(function (row) {
        var track = row.querySelector(".sb-bar").clientWidth;
        var tall = state.tall && row.classList.contains("apart");
        var past = row.querySelector(".sb-out"), pastText = null, pastAt = null;
        row.querySelectorAll(".sb-part").forEach(function (el) {
          var type = el.getAttribute("data-type"), text = el.querySelector(".sb-value").textContent;
          var width = track * Number(el.getAttribute("data-width")) / 100;
          el.classList.remove("no-value", "small-value", "with-name");
          if (tall) {
            if (width < textWidth(text, "600 22px") + 24) el.classList.add(width < textWidth(text, "600 13px") + 9 ? "no-value" : "small-value");
            else if (width >= textWidth(words[type] || "", "600 13px") + 24) el.classList.add("with-name");
          } else if (width < textWidth(text, "600 12px") + 9) {
            el.classList.add("no-value");
            if (state.type === type) { pastText = text; pastAt = el.getAttribute("data-width") + "%"; }
          }
        });
        if (past.textContent !== (pastText || "") || past.style.left !== (pastAt || "")) {
          past.style.transition = "none"; past.classList.remove("on"); void past.offsetWidth; past.style.transition = "";
          past.textContent = pastText || ""; past.style.left = pastAt || "";
        }
        past.classList.toggle("on", pastText !== null);
      });
    });
  }

  function change(to) {
    var moved = false;
    Object.keys(to).forEach(function (key) { if (state[key] !== to[key]) { state[key] = to[key]; moved = true; } });
    if (moved) render();
    return moved;
  }

  function show(next, atOnce) {
    clearTimeout(timer);
    var first, second;
    if (next === "all")       { first = { type: null, sorted: null }; second = { tall: true }; }
    else if (next === "full") { first = { tall: false, sorted: null }; second = { type: null }; }
    else                      { first = { tall: false, type: next };  second = { sorted: next }; }
    if (change(first) && !atOnce && !STILL) timer = setTimeout(function () { change(second); }, STEP_MS);
    else change(second);

    view = next;
    buttons.forEach(function (button) { button.setAttribute("aria-pressed", button.getAttribute("data-view") === view ? "true" : "false"); });
    status.textContent = (COMPOSITION_STATUS[view] || COMPOSITION_STATUS.type).replace("{type}", words[view] || "");
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var wanted = button.getAttribute("data-view");
      show(wanted === view ? "full" : wanted);
    });
  });

  render();
  if (COMPOSITION_FIRST_VIEW !== "full" && words[COMPOSITION_FIRST_VIEW]) show(COMPOSITION_FIRST_VIEW, true);
  status.textContent = "";
  whenLayoutChanges(fitLabels, panels[0].box);
}

function drawPovertyByRace(data) {
  var chart = data.charts.s1_9_poverty_by_race;
  var box = document.getElementById("chart-poverty-panels");
  var last = chart.years.length - 1;
  var top = roundStep(chart.highest_rate);
  var someUnreliable = false;
  var panels = [];
  var only = null;

  var switcher = document.getElementById("poverty-years");
  var buttons = chart.years.map(function (year, y) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "view-button";
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = '<span class="swatch" style="background:' + WCA.db.race.all.steps[y] + '"></span>';
    button.appendChild(document.createTextNode(year + (y === last ? " (full color)" : " (lighter)")));
    button.addEventListener("click", function () { showYear(y); });
    switcher.appendChild(button);
    return button;
  });

  function showYear(y) {
    only = (only === y) ? null : y;
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === only ? "true" : "false"); });
    panels.forEach(function (panel) {
      if (!STILL) panel.options.animation = { duration: 450 };
      chart.years.forEach(function (year, i) { panel.setDatasetVisibility(i, only === null || i === only); });
      panel.update();
    });
  }

  chart.order.forEach(function (key) {
    var group = chart.groups[key];
    var steps = WCA.db.race[key].steps;
    var panel = document.createElement("div");
    panel.className = "sm-panel";
    panel.innerHTML = '<h4></h4><div class="chart-box"><canvas></canvas></div>';
    panel.querySelector("h4").textContent = group.label;
    box.appendChild(panel);
    var canvas = panel.querySelector("canvas");

    panels.push(new Chart(canvas, {
      type: "bar",
      data: {
        labels: chart.ages,
        datasets: chart.years.map(function (year, y) {
          return { label: String(year), data: group.rates.map(function (pair) { return pair[y]; }), backgroundColor: steps[y] };
        }),
      },
      options: {
        datasets: { bar: { barPercentage: 0.9, categoryPercentage: 0.72, maxBarThickness: 26 } },
        layout: { padding: { top: 16 } },
        onClick: function (event, bars) { if (bars.length) showYear(bars[0].datasetIndex); },
        onHover: function (event, bars) { event.native.target.style.cursor = bars.length ? "pointer" : "default"; },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 12 }, maxRotation: 0, autoSkip: false,
               callback: function (value) { var age = this.getLabelForValue(value); return this.chart.width < 190 ? wrap(age, 6) : age; } } },
          y: { beginAtZero: true, max: top, ticks: { callback: pctTick, stepSize: 10, font: { size: 12 } } },
        },
        plugins: {
          barNotes: { size: 12, text: function (d, i) {
            var rate = group.rates[i][d];
            if (d !== (only === null ? last : only) || rate === null) return null;
            return rate.toFixed(1) + (group.unreliable[i][d] ? "†" : "");
          } },
          tooltip: { callbacks: {
            title: function (items) { return group.label + ", " + chart.ages[items[0].dataIndex].toLowerCase(); },
            label: function (item) {
              var i = item.dataIndex, y = item.datasetIndex;
              if (group.rates[i][y] === null) return chart.years[y] + ": no estimate";
              var lines = [chart.years[y] + ": " + WCA.fmt.pct(group.rates[i][y]) +
                           (group.margins[i][y] === null ? "" : " (± " + group.margins[i][y].toFixed(1) + " points)"),
                           WCA.fmt.count(group.below_poverty[i][y]) + " of " + WCA.fmt.count(group.people[i][y]) + " people"];
              if (group.unreliable[i][y]) lines.push("Unreliable estimate");
              if (group.five_year[i][y]) lines.push("Five-year estimate");
              return lines;
            },
          } },
        },
      },
      plugins: [barNotes],
    }));

    group.unreliable.forEach(function (pair) { if (pair.indexOf(true) >= 0) someUnreliable = true; });
    describe(canvas, group.label + ", poverty rate. " + chart.ages.map(function (age, i) {
      return age + ": " + chart.years.map(function (year, y) { return WCA.fmt.pct(group.rates[i][y]) + " in " + year; }).join(", ");
    }).join("; ") + ".");
  });

  document.getElementById("note-poverty-unreliable").hidden = !someUnreliable;
  document.getElementById("note-poverty-five-year").hidden = !chart.five_year_used;
}

function drawRentAndChildCare(data) {
  var chart = data.charts.s1_10_rent_and_child_care;
  var box = document.getElementById("chart-rent");
  var colors = { care: WCA.colors.blue, rent: WCA.db.teal.full, left: WCA.db.remainder };
  var rings = {};

  chart.families.forEach(function (family) {
    var cell = box.querySelector('.donut-cell[data-family="' + family.key + '"]');
    var room = parseFloat(getComputedStyle(cell.querySelector(".donut-box")).getPropertyValue("--labels")) || 52;
    rings[family.key] = new Chart(cell.querySelector("canvas"), {
      type: "doughnut",
      data: {
        labels: RING_WORDS.parts,
        datasets: [{ data: [0, 0, 1], backgroundColor: [colors.care, colors.rent, colors.left],
                     borderColor: SURFACE, borderWidth: 2, hoverBorderColor: SURFACE, hoverOffset: 0 }],
      },
      options: {
        cutout: "66%",
        layout: { padding: { bottom: room } },
        plugins: {
          ringPointers: { parts: [] },
          tooltip: { callbacks: {
            title: function () { return family.label; },
            label: function (item) { return item.label + ": " + WCA.fmt.dollars(item.raw) + " a month"; },
          } },
        },
      },
      plugins: [ringPointers],
    });
  });

  function show(y, moving) {
    var rent = chart.rent[y], care = chart.infant_care[y];
    chart.families.forEach(function (family) {
      var cell = box.querySelector('.donut-cell[data-family="' + family.key + '"]');
      var ring = rings[family.key];
      var left = family.left[y];
      var over = left < 0;

      ring.data.datasets[0].data = [care, rent.value, Math.max(left, 0)];
      var costs = (care + rent.value) / (care + rent.value + Math.max(left, 0));
      ring.options.rotation = 180 - costs * 180;
      ring.options.plugins.ringPointers.parts = [
        { index: 1, side: "left",  lines: [RING_WORDS.rent, WCA.fmt.pct(family.rent_share_pct[y])] },
        { index: 0, side: "right", lines: [RING_WORDS.care, WCA.fmt.pct(family.care_share_pct[y])] },
      ];
      if (moving && !STILL) ring.options.animation = { duration: 500 };
      ring.update();

      cell.querySelector(".js-income").textContent = WCA.fmt.dollars(family.income_monthly[y]);
      cell.querySelector(".js-left-words").textContent = over ? RING_WORDS.short : RING_WORDS.left;
      cell.querySelector(".js-left").textContent = (over ? "−" : "") + WCA.fmt.dollars(Math.abs(left));
      cell.querySelector(".donut-center").classList.toggle("short", over);
      describe(ring.canvas, family.label + ", " + chart.years[y] + ": median monthly income " + WCA.fmt.dollars(family.income_monthly[y]) +
        "; rent " + WCA.fmt.pct(family.rent_share_pct[y]) + " of it, infant child care " + WCA.fmt.pct(family.care_share_pct[y]) +
        "; " + (over ? "short by " : "left to live on ") + WCA.fmt.dollars(Math.abs(left)) + ".");
    });

    box.querySelector(".js-rent").textContent = WCA.fmt.dollars(rent.value);
    box.querySelector(".js-rent-month").textContent = rent.label + (rent.is_that_january ? "" : ", " + RING_WORDS.standIn);
    box.querySelector(".js-care").textContent = WCA.fmt.dollars(care);

    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === y ? "true" : "false"); });
  }

  var switcher = document.getElementById("rent-years");
  var buttons = chart.years.map(function (year, y) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = year;
    button.addEventListener("click", function () { show(y, true); });
    switcher.appendChild(button);
    return button;
  });
  show(chart.years.length - 1);
}

function drawCostOfLiving(data) {
  var chart = data.charts.s1_11_cost_of_living;
  var table = document.getElementById("table-costs");

  table.querySelectorAll(".js-latest-change").forEach(function (cell) {
    var item = chart.items[cell.getAttribute("data-item")];
    var change = item ? item.latest_change_pct : null;
    cell.textContent = (change === null || change === undefined) ? "—" : WCA.fmt.change(change);
  });

  var headings = table.querySelectorAll("thead th");
  table.querySelectorAll("tbody tr").forEach(function (row) {
    row.querySelectorAll("td").forEach(function (cell, i) {
      cell.setAttribute("data-label", headings[i + 1].textContent.replace(/\s+/g, " ").trim());
    });
  });
}

function drawInflation(data) {
  var chart = data.charts.s1_12_inflation;
  var canvas = document.getElementById("chart-inflation");
  var end = chart.values.length - 1;

  var notes = [
    { index: chart.months.indexOf(chart.low.month), lines: [WCA.fmt.pct(chart.low.value)], place: "below" },
    { index: chart.months.indexOf(chart.peak.month), lines: [WCA.fmt.pct(chart.peak.value)] },
  ];

  var series = lineSeries("Inflation", chart.values, WCA.colors.blue);
  series.borderWidth = 2;
  series.pointRadius = function (context) { return context.dataIndex === end ? 4 : 0; };
  series.pointHoverRadius = 5;

  new Chart(canvas, {
    type: "line",
    data: { labels: chart.months, datasets: [series] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 20, right: 14 } },
      scales: {
        x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0,
             callback: function (value, index) {
               var month = chart.months[index];
               if (month.slice(5) !== "01") return null;
               var year = Number(month.slice(0, 4));
               return (this.chart.width < 520 && year % 2) ? null : year;
             } } },
        y: { ticks: { callback: pctTick },
             grid: { color: function (context) { return context.tick && context.tick.value === 0 ? WCA.colors.muted : GRID; } } },
      },
      plugins: {
        pointWords: { size: 12, weight: "600", notes: notes },
        tooltip: { callbacks: {
          title: function (items) { return monthName(chart.months[items[0].dataIndex]); },
          label: function (item) { return WCA.fmt.pct(item.parsed.y) + " higher than a year earlier"; },
        } },
      },
    },
    plugins: [pointWords, hoverLine],
  });

  describe(canvas, chart.title + ", " + chart.first.label + " to " + chart.latest.label + ". Lowest " + WCA.fmt.pct(chart.low.value) +
    " in " + chart.low.label + ", highest " + WCA.fmt.pct(chart.peak.value) + " in " + chart.peak.label +
    ", latest " + WCA.fmt.pct(chart.latest.value) + " in " + chart.latest.label + ".");
}

function drawSignsOfDistress(data) {
  var chart = data.charts.s1_13_signs_of_distress;
  var food = chart.food, snap = chart.snap, premiums = chart.premiums;

  var foodSeries = [
    { label: FOOD_BAR_NAMES.food, color: WCA.cssVar("--db-food-insecure"), values: food.food_insecure_pct },
    { label: FOOD_BAR_NAMES.poverty, color: WCA.cssVar("--db-poverty"), values: food.poverty_pct },
  ];
  var foodKey = document.getElementById("legend-food");
  WCA.legend(foodKey, foodSeries);
  var foodCanvas = document.getElementById("chart-food");
  var highest = Math.max.apply(null, food.food_insecure_pct.concat(food.poverty_pct));
  new Chart(foodCanvas, {
    type: "bar",
    data: {
      labels: food.places.map(function (place) {
        return wrap(place.replace(/-/g, "- "), 9).map(function (line) { return line.replace(/- /g, "-"); });
      }),
      datasets: foodSeries.map(function (s) { return { label: s.label, data: s.values, backgroundColor: s.color }; }),
    },
    options: {
      indexAxis: "y",
      datasets: { bar: { barPercentage: 0.96, categoryPercentage: 0.84, borderRadius: 3 } },
      layout: { padding: { right: 4 } },
      scales: {
        x: { beginAtZero: true, max: Math.ceil(highest * 1.03 * 2) / 2, ticks: { stepSize: 4, includeBounds: false, callback: pctTick } },
        y: { grid: { display: false }, ticks: { color: WCA.colors.ink, font: { size: 13, weight: "600" } } },
      },
      plugins: {
        valuesInBars: { format: WCA.fmt.pct, names: true, onNames: function (fit) { if (foodKey.hidden !== fit) foodKey.hidden = fit; } },
        tooltip: { callbacks: {
          title: function (items) { return food.places[items[0].dataIndex]; },
          label: function (item) {
            var i = item.dataIndex;
            if (item.datasetIndex === 0) return ["Food insecure: " + WCA.fmt.pct(food.food_insecure_pct[i]),
                                                 WCA.fmt.count(food.people_food_insecure[i]) + " of " + WCA.fmt.count(food.population[i]) + " people"];
            return "Below the poverty level: " + WCA.fmt.pct(food.poverty_pct[i]);
          },
        } },
      },
    },
    plugins: [valuesInBars],
  });
  describe(foodCanvas, "Food insecurity and poverty, " + food.year + ". " + food.places.map(function (place, i) {
    return place + ": " + WCA.fmt.pct(food.food_insecure_pct[i]) + " food insecure, " + WCA.fmt.pct(food.poverty_pct[i]) + " below the poverty level";
  }).join("; ") + ".");

  var snapCanvas = document.getElementById("chart-snap");
  var snapEnd = snap.values.length - 1;
  var snapLines = [], snapFirst = Math.floor(Math.min.apply(null, snap.values) / 10000) * 10000;
  for (var snapLine = snapFirst; snapLine - 20000 < Math.max.apply(null, snap.values); snapLine += 20000) snapLines.push(snapLine);
  var area = lineSeries("SNAP recipients", snap.values, WCA.colors.blue);
  area.borderWidth = 0;
  area.pointRadius = 0;
  area.fill = "origin";
  area.backgroundColor = function (context) {
    var plot = context.chart.chartArea;
    if (!plot) return WCA.colors.blue;
    var blend = context.chart.ctx.createLinearGradient(plot.left, 0, plot.right, 0);
    blend.addColorStop(0, WCA.colors.blue);
    blend.addColorStop(1, WCA.colors.green);
    return blend;
  };
  new Chart(snapCanvas, {
    type: "line",
    data: { labels: snap.years, datasets: [area] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 18, right: 10 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(4) } },
        y: { min: snapFirst - 10000, max: snapLines[snapLines.length - 1],
             afterBuildTicks: function (axis) { axis.ticks = snapLines.map(function (value) { return { value: value }; }); },
             ticks: { callback: compactCount } },
      },
      plugins: {
        pointWords: { size: 12, weight: "600", notes: [{ index: 0, lines: [WCA.fmt.count(snap.values[0])] }, { index: snapEnd, lines: [WCA.fmt.count(snap.values[snapEnd])] }] },
        tooltip: { callbacks: {
          title: function (items) { return "July " + items[0].label; },
          label: function (item) { return WCA.fmt.count(item.parsed.y) + " people receiving SNAP"; },
        } },
      },
    },
    plugins: [pointWords, hoverLine],
  });
  describe(snapCanvas, "SNAP recipients in Westchester each July: " + WCA.fmt.count(snap.first.value) + " in " + snap.first.year +
    ", a high of " + WCA.fmt.count(snap.peak.value) + " in " + snap.peak.year + ", " + WCA.fmt.count(snap.last.value) + " in " + snap.last.year + ".");

  var premiumColors = { ny: WCA.cssVar("--db-premium-ny"), us: WCA.cssVar("--db-premium-us") };
  var premiumCanvas = document.getElementById("chart-premiums");
  var premiumEnd = premiums.years.length - 1;
  new Chart(premiumCanvas, {
    type: "line",
    data: {
      labels: premiums.years,
      datasets: premiums.series.map(function (s) {
        var line = lineSeries(s.label, s.values, premiumColors[s.key]);
        line.borderWidth = 4;
        line.pointRadius = 0;
        line.pointHoverRadius = 5;
        return line;
      }),
    },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 8, right: 50 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(3) } },
        y: { beginAtZero: true, ticks: { callback: function (v) { return WCA.fmt.dollars(v); }, maxTicksLimit: 6 } },
      },
      plugins: {
        endLabels: { last: true, format: WCA.fmt.dollars },
        lineNames: { names: premiums.series.map(function (s) { return PREMIUM_LINE_NAMES[s.key] || s.label; }), size: 15 },
        tooltip: { callbacks: { label: function (item) { return item.dataset.label + ": " + WCA.fmt.dollars(item.parsed.y) + " a month"; } } },
      },
    },
    plugins: [WCA.plugins.endLabels, lineNames, hoverLine],
  });
  describe(premiumCanvas, "Monthly benchmark premium. " + premiums.series.map(function (s) {
    return s.label + ": " + WCA.fmt.dollars(s.values[0]) + " in " + premiums.years[0] + ", " +
           WCA.fmt.dollars(s.values[premiumEnd]) + " in " + premiums.years[premiumEnd];
  }).join("; ") + ".");
}

function drawHomelessChildren(data) {
  var chart = data.charts.s1_14_homeless_children;
  var canvas = document.getElementById("chart-homeless");
  var frame = canvas.parentNode;
  var colors = { nysed: WCA.colors.blue, hud: WCA.db.teal.full };
  var textColors = { nysed: WCA.colors.blue, hud: WCA.db.tealText };
  var note = document.getElementById("note-homeless");

  var notes = [];
  chart.series.forEach(function (s, d) {
    var known = s.values.map(function (v, i) { return v === null ? null : i; }).filter(function (i) { return i !== null; });
    var first = known[0], latest = known[known.length - 1];
    var lowest = known.reduce(function (a, b) { return s.values[b] < s.values[a] ? b : a; });
    notes.push({ dataset: d, index: first, lines: [WCA.fmt.count(s.values[first])], place: "below" });
    notes.push({ dataset: d, index: latest, lines: [WCA.fmt.count(s.values[latest])] });
    if (lowest !== first && lowest !== latest) notes.push({ dataset: d, index: lowest, lines: [WCA.fmt.count(s.values[lowest])], place: "below" });
  });

  function headroom(width) { return width < 480 ? "32%" : "8%"; }

  function heightAt(points, x) {
    for (var i = 1; i < points.length; i++) {
      if (x <= points[i].x) {
        var a = points[i - 1], b = points[i];
        return a.y + (b.y - a.y) * Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x || 1)));
      }
    }
    return points[points.length - 1].y;
  }
  function reach(points, from, to) {
    var ys = [heightAt(points, from), heightAt(points, to)];
    points.forEach(function (point) { if (point.x >= from && point.x <= to) ys.push(point.y); });
    return { highest: Math.min.apply(null, ys), lowest: Math.max.apply(null, ys) };
  }

  function placeWords(drawn) {
    var area = drawn.chartArea;
    var lines = chart.series.map(function (s, d) {
      return drawn.getDatasetMeta(d).data.filter(function (point) { return !point.skip; });
    });

    var names = [];
    chart.series.forEach(function (s, d) {
      var name = frame.querySelector('.line-name[data-series="' + s.key + '"]');
      if (!name) return;
      name.style.color = textColors[s.key];
      name.style.maxWidth = Math.max(120, area.right - area.left - 78) + "px";
      var left = area.left + 8;
      var top = Math.max(reach(lines[d], left, left + name.offsetWidth).highest - name.offsetHeight - 9, 0);
      name.style.left = left + "px";
      name.style.top = top + "px";
      name.classList.add("placed");
      names[d] = { left: left, right: left + name.offsetWidth, top: top };
    });

    if (!note) return;
    if (note.parentNode !== frame) frame.appendChild(note);
    note.classList.remove("above");
    var right = area.right - 6, left = right - note.offsetWidth, CLEAR = 30;
    var from = reach(lines[0], left, right).lowest + CLEAR;
    var to = reach(lines[1], left, right).highest - CLEAR;
    if (names[1] && names[1].right > left) to = Math.min(to, names[1].top - 8);
    if (left >= area.left + 8 && to - from >= note.offsetHeight) {
      note.style.left = left + "px";
      note.style.top = (from + (to - from - note.offsetHeight) / 2) + "px";
      note.classList.add("placed");
    } else {
      note.classList.remove("placed");
      note.classList.add("above");
      note.style.left = note.style.top = "";
      frame.parentNode.insertBefore(note, frame);
    }
  }

  new Chart(canvas, {
    type: "line",
    data: { labels: chart.years, datasets: chart.series.map(function (s) { return lineSeries(s.label, s.values, colors[s.key]); }) },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 20, right: 12 } },
      onResize: function (resized, size) { resized.options.scales.y.grace = headroom(size.width); },
      scales: {
        x: { ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(1) } },
        y: { beginAtZero: true, grace: headroom(frame.clientWidth), ticks: { callback: WCA.fmt.count, maxTicksLimit: 7 } },
      },
      plugins: {
        pointWords: { size: 12, weight: "600", notes: notes },
        tooltip: { callbacks: {
          label: function (item) {
            var s = chart.series[item.datasetIndex], year = chart.years[item.dataIndex];
            var lines = [(s.key === "nysed" ? "NYSED, school year " + s.school_years[item.dataIndex] : "HUD, January " + year) +
                         ": " + WCA.fmt.count(item.parsed.y)];
            if (s.notes[year]) lines.push("(" + s.notes[year] + ")");
            return lines;
          },
        } },
      },
    },
    plugins: [pointWords, hoverLine, { id: "placeWords", afterUpdate: placeWords }],
  });

  describe(canvas, chart.title + ". " + chart.series.map(function (s) {
    return s.label + ": " + chart.years.map(function (year, i) { return year + " " + WCA.fmt.count(s.values[i]); }).join(", ");
  }).join(". ") + ".");
}

function drawCreditCardDebt(data) {
  var chart = data.charts.s1_16_credit_card_debt;
  var canvas = document.getElementById("chart-credit-card");
  var frame = canvas.parentNode;
  var note = document.getElementById("note-credit-card");
  var end = chart.values.length - 1;
  var shortest = Math.min.apply(null, chart.values);

  function placeNote(drawn) {
    if (!note) return;
    var area = drawn.chartArea;
    if (note.parentNode !== frame) frame.appendChild(note);
    note.classList.remove("above");
    var from = drawn.scales.y.getPixelForValue(shortest) + 14, to = area.bottom - 14;
    var width = note.offsetWidth, height = note.offsetHeight;
    if (area.right - area.left >= width + 16 && to - from >= height) {
      note.style.left = (area.left + (area.right - area.left - width) / 2) + "px";
      note.style.top = (from + (to - from - height) / 2) + "px";
      note.classList.add("placed");
    } else {
      note.classList.remove("placed");
      note.classList.add("above");
      note.style.left = note.style.top = "";
      frame.parentNode.insertBefore(note, frame);
    }
  }

  new Chart(canvas, {
    type: "bar",
    data: { labels: chart.years, datasets: [{ label: "Credit card debt per person", data: chart.values, backgroundColor: WCA.colors.blue }] },
    options: {
      datasets: { bar: { barPercentage: 0.9, categoryPercentage: 0.92 } },
      layout: { padding: { top: 20 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(1) } },
        y: { beginAtZero: true, ticks: { callback: function (v) { return WCA.fmt.dollars(v); }, maxTicksLimit: 6 } },
      },
      plugins: {
        barNotes: { size: 12, text: function (d, i) { return (i === 0 || i === end) ? WCA.fmt.dollars(chart.values[i]) : null; } },
        tooltip: { callbacks: {
          title: function (items) { return "End of " + items[0].label; },
          label: function (item) { return WCA.fmt.dollars(item.parsed.y) + " per person"; },
        } },
      },
    },
    plugins: [barNotes, { id: "placeNote", afterUpdate: placeNote }],
  });

  describe(canvas, chart.title + ". " + chart.years.map(function (year, i) { return year + ": " + WCA.fmt.dollars(chart.values[i]); }).join(", ") + ".");
}

function drawInfantCareCost(data) {
  var chart = data.charts.s2_3_infant_care_cost;
  var canvas = document.getElementById("chart-infant-care");
  var frame = canvas.parentNode;
  var circle = document.getElementById("circle-infant-care"), gapNote = document.getElementById("note-infant-care-gap");
  var color = WCA.colors.blue, pale = WCA.colors.blue100;
  var end = chart.years.length - 1;

  var STEP = 250;
  var known = chart.values.filter(function (value) { return value !== null; });
  var low = Math.floor(Math.min.apply(null, known) / STEP) * STEP, high = Math.ceil(Math.max.apply(null, known) / STEP) * STEP;

  var notes = [], fewer = [];
  chart.years.forEach(function (year, i) {
    if (chart.values[i] === null) return;
    var words = [WCA.fmt.dollars(chart.values[i])], middle = INFANT_CARE_MIDDLE_YEARS.indexOf(year);
    var note = i === end ? { index: i, lines: words, side: "left", size: 18, color: color }
             : i === 0 ? { index: i, lines: words, side: "right" }
             : middle >= 0 ? { index: i, lines: words, side: "left" } : null;
    if (!note) return;
    notes.push(note);
    if (i === 0 || i === end || middle % 2 === 0) fewer.push(note);
  });

  var series = dotsAcrossGaps(lineSeries("Infant care at a center", chart.values, color), pale);

  function distance(px, py, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.sqrt(Math.pow(px - a.x - t * dx, 2) + Math.pow(py - a.y - t * dy, 2));
  }

  var LARGEST = 208, SMALLEST = 150, CLEAR = 12;
  function placeGraphic(drawn) {
    var area = drawn.chartArea;
    var points = drawn.getDatasetMeta(0).data.filter(function (point) { return !point.skip; });
    var placed = null;
    if (circle) {
      if (circle.parentNode !== frame) frame.appendChild(circle);
      circle.classList.remove("above");
      for (var size = LARGEST; size >= SMALLEST && !placed; size -= 2) {
        var r = size / 2, cx = frame.clientWidth - r - 1, cy = area.bottom - r - 3, near = Infinity;
        for (var i = 1; i < points.length; i++) near = Math.min(near, distance(cx, cy, points[i - 1], points[i]));
        if (near >= r + CLEAR) placed = { size: size, r: r, cx: cx, cy: cy };
      }
      if (placed) {
        circle.style.setProperty("--circle", placed.size + "px");
        circle.style.left = (placed.cx - placed.r) + "px";
        circle.style.top = (placed.cy - placed.r) + "px";
        circle.classList.add("placed");
      } else {
        circle.classList.remove("placed");
        circle.classList.add("above");
        circle.style.left = circle.style.top = "";
        circle.style.removeProperty("--circle");
        frame.parentNode.insertBefore(circle, frame);
      }
    }
    if (gapNote) {
      var missing = chart.values.indexOf(null);
      if (missing < 0) { gapNote.hidden = true; return; }
      var width = gapNote.offsetWidth, height = gapNote.offsetHeight;
      var top = area.bottom - height - 8;
      var left = drawn.scales.x.getPixelForValue(missing) - width / 2;
      if (placed) {
        var dy = Math.max(Math.abs(top - placed.cy), Math.abs(top + height - placed.cy));
        var edge = dy < placed.r ? placed.cx - Math.sqrt(placed.r * placed.r - Math.pow(Math.min(Math.abs(top - placed.cy), Math.abs(top + height - placed.cy)), 2)) : Infinity;
        left = Math.min(left, edge - width - 10);
      }
      gapNote.style.left = Math.max(left, area.left + 4) + "px";
      gapNote.style.top = top + "px";
      gapNote.classList.add("placed");
    }
  }

  new Chart(canvas, {
    type: "line",
    data: { labels: chart.years, datasets: [series] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 8, right: 16 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(2) } },
        y: { min: low, max: high, ticks: { stepSize: STEP, callback: function (value) { return WCA.fmt.dollars(value); } } },
      },
      plugins: {
        pointWords: { size: 13, notes: notes, narrow: 520, narrowNotes: fewer },
        tooltip: { callbacks: {
          title: function (items) { return String(items[0].label); },
          label: function (item) { return WCA.fmt.dollars(item.parsed.y) + " a month"; },
        } },
      },
    },
    plugins: [pointWords, hoverLine, { id: "placeGraphic", afterUpdate: placeGraphic }],
  });

  describe(canvas, chart.title + ". " + chart.years.map(function (year, i) {
    return year + ": " + (chart.values[i] === null ? "no figure" : WCA.fmt.dollars(chart.values[i]));
  }).join(", ") + ".");
}

function drawInfantCareShare(data) {
  var chart = data.charts.s2_4_infant_care_share;
  var card = document.getElementById("card-2-4");
  var box = document.getElementById("chart-care-share");
  var status = document.getElementById("care-share-status");
  var shown = chart.years.length - 1;
  box.style.setProperty("--at", chart.benchmark_pct / 100);

  function numbersOf(y) {
    var numbers = { year: chart.years[y], all_income: chart.all_families.income[y], all_spent_pct: chart.all_families.spent_pct[y] };
    chart.families.forEach(function (family) {
      numbers[family.key] = { income: family.income[y], spent_pct: family.spent_pct[y], remaining_pct: family.remaining_pct[y],
                              spent_whole: family.spent_whole[y], cents_per_dollar: family.cents_per_dollar[y] };
    });
    return numbers;
  }

  function fitValues() {
    chart.families.forEach(function (family) {
      var row = box.querySelector('.shb-row[data-family="' + family.key + '"]');
      var spent = row.querySelector(".shb-part.spent"), rest = row.querySelector(".shb-part.rest");
      spent.classList.remove("small", "outside");
      rest.classList.remove("small");
      var large = parseFloat(getComputedStyle(rest.querySelector(".shb-value")).fontSize) || 27;
      function big(text) { return textWidth(text, "700 " + large + "px") + 24; }
      function little(text) { return textWidth(text, "700 13px") + 10; }
      var track = row.querySelector(".shb-bar").clientWidth;
      var spentWidth = track * family.spent_pct[shown] / 100, restWidth = track - spentWidth;
      var spentText = spent.querySelector(".shb-value").textContent, restText = rest.querySelector(".shb-value").textContent;
      var taken = 0;
      if (spentWidth < big(spentText)) {
        if (spentWidth < little(spentText)) { spent.classList.add("outside"); taken = little(spentText); }
        else spent.classList.add("small");
      }
      if (restWidth - taken < big(restText)) rest.classList.add("small");
    });
  }

  function show(y) {
    shown = y;
    chart.families.forEach(function (family) {
      var row = box.querySelector('.shb-row[data-family="' + family.key + '"]');
      var spent = row.querySelector(".shb-part.spent"), rest = row.querySelector(".shb-part.rest");
      spent.style.width = family.spent_pct[y] + "%";
      spent.querySelector(".shb-value").textContent = WCA.fmt.pct(family.spent_pct[y]);
      rest.querySelector(".shb-value").textContent = WCA.fmt.pct(family.remaining_pct[y]);
      row.querySelector(".js-income").textContent = WCA.fmt.dollars(family.income[y]);
      var who = "<strong>" + plainText(family.label) + ", " + chart.years[y] + "</strong><br>";
      spent.tip = who + WCA.fmt.pct(family.spent_pct[y]) + " of the median income (" + WCA.fmt.dollars(family.income[y]) +
                  ") pays for a year of infant care (" + WCA.fmt.dollars(chart.annual_cost[y]) + ")";
      rest.tip = who + WCA.fmt.pct(family.remaining_pct[y]) + " of the median income is left after a year of infant care";
    });
    refill(card, "charts.s2_4_infant_care_share.latest.", numbersOf(y));
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === y ? "true" : "false"); });
    fitValues();
    describe(box.querySelector(".shb-rows"), "Share of median family income spent on a year of infant care, " + chart.years[y] + ". " + chart.families.map(function (family) {
      return family.label + ": " + WCA.fmt.pct(family.spent_pct[y]) + " of " + WCA.fmt.dollars(family.income[y]);
    }).join("; ") + ". The federal affordability benchmark is " + WCA.fmt.pct(chart.benchmark_pct, 0) + ".");
  }

  var switcher = document.getElementById("care-share-years");
  var buttons = chart.years.map(function (year, y) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = year;
    button.addEventListener("click", function () { show(y); status.textContent = "Showing " + year + "."; });
    switcher.appendChild(button);
    return button;
  });
  show(shown);
  hoverTips(box);
  whenLayoutChanges(fitValues, box);
}

function drawIncomeLimits(data) {
  var chart = data.charts.s2_8_income_limits;
  var box = document.getElementById("chart-income-limits");
  var rowsBox = box.querySelector(".rb-rows"), top = box.querySelector(".rb-top"), bubble = box.querySelector(".rb-bubble");
  var status = document.getElementById("income-limits-status");
  var hint = status.textContent;
  var homes = chart.households, first = homes[0], last = homes[homes.length - 1];

  var STEP = 10000;
  var low = Math.floor(Math.min.apply(null, homes.map(function (h) { return h.ccap_limit; })) / STEP) * STEP;
  var high = Math.ceil(Math.max.apply(null, homes.map(function (h) { return h.works_limit; })) / STEP) * STEP + STEP;
  function share(amount) { return (amount - low) / (high - low); }
  function place(amount) { return (share(amount) * 100).toFixed(3) + "%"; }
  function thousands(amount) { return "$" + (amount / 1000) + "k"; }

  var html = '<div class="rb-grid" aria-hidden="true">';
  for (var line = low + STEP; line <= high - STEP; line += STEP) html += '<span style="left:' + place(line) + '"></span>';
  html += "</div>";
  homes.forEach(function (h, i) {
    var ccap = WCA.fmt.dollars(h.ccap_limit), works = WCA.fmt.dollars(h.works_limit);
    html += '<div class="rb-row" data-size="' + h.size + '">' +
      '<button type="button" class="rb-tag" aria-pressed="false" aria-label="Household of ' + h.size + ": " + INCOME_LIMIT_NAMES.ccap + " " + ccap + ", " +
        INCOME_LIMIT_NAMES.works + " " + works + '">' + h.size + "</button>" +
      '<div class="rb-track">' +
        '<div class="rb-band" style="left:calc(' + place(h.ccap_limit) + ' - var(--half));width:calc(' + ((share(h.works_limit) - share(h.ccap_limit)) * 100).toFixed(3) + '% + var(--half))"></div>' +
        '<div class="rb-bar" style="width:' + place(h.ccap_limit) + '">' + (h === last ? '<span class="rb-name">' + plainText(INCOME_LIMIT_NAMES.ccap) + "</span>" : "") +
          '<span class="rb-value">' + ccap + "</span></div>" +
        '<div class="rb-dot" style="left:' + place(h.works_limit) + '"></div>' +
        '<div class="rb-limit" style="left:' + place(h.works_limit) + '"><span class="rb-value">' + works + "</span>" +
          (h === first ? '<span class="rb-name">' + plainText(INCOME_LIMIT_NAMES.works) + "</span>" : "") + "</div>" +
      "</div>" +
      '<p class="rb-caption"><span class="ccap">' + plainText(INCOME_LIMIT_NAMES.ccap) + " <b>" + ccap + '</b></span> · <span class="works">' +
        plainText(INCOME_LIMIT_NAMES.works) + " <b>" + works + "</b></span></p>" +
    "</div>";
  });
  rowsBox.innerHTML = html;
  var rows = Array.prototype.slice.call(rowsBox.querySelectorAll(".rb-row"));
  rows.forEach(function (row, i) {
    var h = homes[i];
    row.tip = "<strong>Household of " + h.size + "</strong><br>" + plainText(INCOME_LIMIT_NAMES.ccap) + ": " + WCA.fmt.dollars(h.ccap_limit) + "<br>" +
              plainText(INCOME_LIMIT_NAMES.works) + ": " + WCA.fmt.dollars(h.works_limit) + "<br>Window between them: " + WCA.fmt.dollars(h.window);
  });

  var axis = "";
  for (var mark = low + STEP; mark <= high - STEP; mark += 2 * STEP) axis += '<span style="left:' + place(mark) + '">' + thousands(mark) + "</span>";
  box.querySelector(".rb-axis").innerHTML = axis;

  function fit() {
    box.classList.remove("compact", "tight");
    var track = rows[0].querySelector(".rb-track").clientWidth;
    if (!track) return;
    var half = parseFloat(getComputedStyle(box).getPropertyValue("--bar")) / 2 || 23;
    var firstBar = track * share(first.ccap_limit), firstValue = WCA.fmt.dollars(first.ccap_limit);
    var afterFirst = track - (track * share(first.works_limit) + half + 7 + textWidth(WCA.fmt.dollars(first.works_limit), "700 13px") + 14 + 10);
    var inLast = track * share(last.ccap_limit) - (textWidth(WCA.fmt.dollars(last.ccap_limit), "700 13px") + 12) - 14 - 12;
    var afterLast = track - (track * share(last.works_limit) + half + 7 + textWidth(WCA.fmt.dollars(last.works_limit), "700 13px") + 14);
    var full = firstBar >= textWidth(firstValue, "700 12px") + 8 && afterLast >= 0 &&
               afterFirst >= textWidth("← " + INCOME_LIMIT_NAMES.works, "600 13px") + 8 && inLast >= textWidth(INCOME_LIMIT_NAMES.ccap, "700 13px");
    box.classList.toggle("compact", !full);
    box.classList.toggle("tight", full && firstBar < textWidth(firstValue, "700 13px") + 12);
    bubble.classList.toggle("placed", full);
    if (!full) return;
    var start = top.clientWidth - track;
    var middle = start + track * (share(first.ccap_limit) + share(first.works_limit)) / 2;
    var left = Math.min(Math.max(middle - bubble.offsetWidth / 2, start), top.clientWidth - bubble.offsetWidth);
    bubble.style.left = left + "px";
    bubble.style.setProperty("--tip", (middle - left - 2) + "px");
  }

  var pressed = null;
  function press(size) {
    pressed = (pressed === size) ? null : size;
    box.classList.toggle("one-on", pressed !== null);
    rows.forEach(function (row, i) {
      var on = homes[i].size === pressed;
      row.classList.toggle("on", on);
      row.querySelector(".rb-tag").setAttribute("aria-pressed", on ? "true" : "false");
      if (on) status.textContent = INCOME_LIMIT_SENTENCE.replace("{size}", homes[i].size).replace("{ccap}", WCA.fmt.dollars(homes[i].ccap_limit))
                                     .replace("{works}", WCA.fmt.dollars(homes[i].works_limit)).replace("{window}", WCA.fmt.dollars(homes[i].window));
    });
    if (pressed === null) status.textContent = hint;
  }
  rowsBox.addEventListener("click", function (event) {
    var el = event.target;
    while (el && el !== rowsBox && !(el.classList && el.classList.contains("rb-row"))) el = el.parentNode;
    if (el && el !== rowsBox) press(Number(el.getAttribute("data-size")));
  });

  fit();
  whenLayoutChanges(fit, box);
  hoverTips(rowsBox);
}

function drawTaxCredits() { labelCells(document.getElementById("table-credits")); }
function drawProgramComparison() { labelCells(document.getElementById("table-programs")); }
function drawProgramsBeforeKindergarten() { labelCells(document.getElementById("table-before-k")); }

function drawThirdGrade(data) {
  var chart = data.charts.s2_11_third_grade;
  var box = document.getElementById("chart-third-grade");
  var groups = box.querySelector(".dsb-groups");

  var html = "";
  chart.subjects.forEach(function (subject, s) {
    html += '<div class="dsb-group"><div class="dsb-subject">' + plainText(subject.label) + '</div><div class="dsb-pair">';
    chart.districts.forEach(function (district) {
      html += '<div class="dsb-bar ' + district.key + '" data-district="' + district.key + '" data-subject="' + s + '" style="width:' + district.rates[s] + '%">' +
              '<span class="dsb-name">' + plainText(district.name) + '</span><span class="dsb-value">' + WCA.fmt.pct(district.rates[s]) + "</span></div>";
    });
    html += "</div></div>";
  });
  groups.innerHTML = html;

  groups.querySelectorAll(".dsb-bar").forEach(function (bar) {
    var s = Number(bar.getAttribute("data-subject"));
    var district = chart.districts.filter(function (d) { return d.key === bar.getAttribute("data-district"); })[0];
    bar.tip = "<strong>" + plainText(district.full_name) + "</strong><br>" + plainText(chart.subjects[s].label) + ", " + plainText(chart.school_year) + ": " +
              WCA.fmt.pct(district.rates[s]) + " proficient<br>" + WCA.fmt.count(district.proficient[s]) + " of " + WCA.fmt.count(district.tested[s]) + " third graders tested";
  });
  hoverTips(groups);

  function fitNames() {
    box.classList.remove("no-names");
    var fits = true;
    groups.querySelectorAll(".dsb-bar").forEach(function (bar) {
      var name = bar.querySelector(".dsb-name"), value = bar.querySelector(".dsb-value");
      if (bar.clientWidth < name.offsetWidth + value.offsetWidth + 34) fits = false;
    });
    box.classList.toggle("no-names", !fits);
  }
  fitNames();
  whenLayoutChanges(fitNames, box);

  describe(groups, chart.title + ". " + chart.subjects.map(function (subject, s) {
    return subject.label + ": " + chart.districts.map(function (district) { return district.name + " " + WCA.fmt.pct(district.rates[s]); }).join(", ");
  }).join("; ") + ".");
}

function drawHeadStart(data) {
  var chart = data.charts.s2_13_head_start;
  var canvas = document.getElementById("chart-head-start");
  var frame = canvas.parentNode;
  var gapNote = document.getElementById("note-head-start-gap");
  var colors = { hs: WCA.cssVar("--db-head-start"), ehs: WCA.cssVar("--db-early-head-start") };
  var pale = { hs: WCA.colors.blue100, ehs: WCA.db.family.father.light };
  var missing = chart.missing_years.length ? chart.years.indexOf(chart.missing_years[0]) : -1;

  var STEP = 15000;
  var highest = Math.max.apply(null, chart.series.map(function (s) { return Math.max.apply(null, s.values.filter(function (v) { return v !== null; })); }));
  var top = Math.ceil(highest / STEP) * STEP;

  var notes = [];
  chart.series.forEach(function (s, d) {
    var known = s.values.map(function (v, i) { return v === null ? null : i; }).filter(function (i) { return i !== null; });
    var wanted = [known[0], known[known.length - 1]];
    if (d === 0 && missing > 0) wanted.push(missing - 1, missing + 1);
    known.forEach(function (i) {
      if (wanted.indexOf(i) >= 0) notes.push({ dataset: d, index: i, lines: [WCA.fmt.count(s.values[i])], place: "below", color: colors[s.key] });
    });
  });

  function placeWords(drawn) {
    placeLineNames(drawn, frame, chart.series, colors, 5);
    if (!gapNote) return;
    if (missing < 0) { gapNote.hidden = true; return; }
    var area = drawn.chartArea;
    if (gapNote.parentNode !== frame) frame.appendChild(gapNote);
    gapNote.classList.remove("under");
    if (area.right - area.left < 400) {
      gapNote.classList.remove("placed");
      gapNote.classList.add("under");
      gapNote.style.left = gapNote.style.top = "";
      frame.parentNode.insertBefore(gapNote, frame.nextSibling);
      return;
    }
    var left = drawn.scales.x.getPixelForValue(missing) - gapNote.offsetWidth / 2;
    gapNote.style.left = Math.min(Math.max(left, area.left + 4), area.right - gapNote.offsetWidth - 4) + "px";
    gapNote.style.top = (area.bottom - gapNote.offsetHeight - 6) + "px";
    gapNote.classList.add("placed");
  }

  new Chart(canvas, {
    type: "line",
    data: { labels: chart.years, datasets: chart.series.map(function (s) { return dotsAcrossGaps(lineSeries(s.label, s.values, colors[s.key]), pale[s.key]); }) },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 8, right: 22 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(1) } },
        y: { min: 0, max: top, ticks: { stepSize: STEP, callback: WCA.fmt.count } },
      },
      plugins: {
        pointWords: { size: 13, notes: notes },
        tooltip: { callbacks: { label: function (item) { return item.dataset.label + ": " + WCA.fmt.count(item.parsed.y) + " children"; } } },
      },
    },
    plugins: [pointWords, hoverLine, { id: "placeWords", afterUpdate: placeWords }],
  });

  describe(canvas, chart.title + ". " + chart.series.map(function (s) {
    return s.label + ": " + chart.years.map(function (year, i) { return year + " " + (s.values[i] === null ? "no figure" : WCA.fmt.count(s.values[i])); }).join(", ");
  }).join(". ") + ".");
}

function drawTherapists(data) {
  var chart = data.charts.s2_15_therapists;
  var canvas = document.getElementById("chart-therapists");
  var STEP = 500;
  var low = Math.floor(Math.min.apply(null, chart.values) / STEP) * STEP - 2 * STEP;
  var high = Math.ceil(Math.max.apply(null, chart.values) / STEP) * STEP + STEP;

  new Chart(canvas, {
    type: "bar",
    data: { labels: chart.years, datasets: [{ label: "Therapists", data: chart.values, backgroundColor: WCA.cssVar("--db-therapists") }] },
    options: {
      datasets: { bar: { barPercentage: 0.62, categoryPercentage: 0.96, borderRadius: 0 } },
      layout: { padding: { top: 6 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(1) } },
        y: { min: low, max: high, ticks: { stepSize: STEP, callback: WCA.fmt.count } },
      },
      plugins: {
        barNotes: { size: 13, text: function (d, i) { return WCA.fmt.count(chart.values[i]); },
                    narrow: 440, narrowText: function (d, i) { return (i === 0 || i === chart.values.length - 1) ? WCA.fmt.count(chart.values[i]) : null; } },
        tooltip: { callbacks: {
          title: function (items) { return String(items[0].label); },
          label: function (item) { return WCA.fmt.count(item.parsed.y) + " therapists"; },
        } },
      },
    },
    plugins: [barNotes],
  });

  describe(canvas, chart.title + ". " + chart.years.map(function (year, i) { return year + ": " + WCA.fmt.count(chart.values[i]); }).join(", ") + ".");
}

function drawEarlyInterventionExits(data) {
  drawOutcomeLines(data.charts.s2_14_early_intervention_exits, document.getElementById("chart-ei-exits"), document.getElementById("key-ei-exits"));
}
function drawPreschoolExits(data) {
  drawOutcomeLines(data.charts.s2_16_preschool_exits, document.getElementById("chart-preschool-exits"), document.getElementById("key-preschool-exits"));
}

function drawOutcomeLines(chart, canvas, key) {
  var frame = canvas.parentNode;
  var names = ["social", "knowledge", "behavior"];
  var colors = {}, textColors = {};
  names.forEach(function (name) { colors[name] = textColors[name] = WCA.cssVar("--db-outcome-" + name); });
  textColors.behavior = WCA.db.calloutText;
  var quiet = WCA.cssVar("--db-quiet");
  var years = chart.years, span = years[years.length - 1] - years[0], end = years.length - 1;
  var only = null;

  var all = [];
  chart.outcomes.forEach(function (o) { o.values.forEach(function (v) { if (v !== null) all.push(v); }); });
  var step = OUTCOME_SCALE.step;
  var low = Math.min(OUTCOME_SCALE.min, Math.floor(Math.min.apply(null, all) / step) * step);
  var high = Math.max(OUTCOME_SCALE.max, Math.ceil(Math.max.apply(null, all) / step) * step);

  var ROOM = 56;
  function sides(width) { return Math.min(Math.max(ROOM * span / Math.max(width - 60 - 2 * ROOM, 120), 0.3), 4); }

  var buttons = chart.outcomes.map(function (o, d) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "key-button";
    button.setAttribute("aria-pressed", "false");
    button.style.setProperty("--hue", colors[o.key]);
    button.innerHTML = '<span class="dot"></span>';
    button.appendChild(document.createTextNode(o.label));
    button.addEventListener("click", function () { show(d); });
    key.appendChild(button);
    return button;
  });

  var valueLabels = {
    id: "outcomeValues",
    afterDatasetsDraw: function (drawn) {
      var ctx = drawn.ctx, area = drawn.chartArea;
      ctx.save();
      ctx.font = "700 13px " + WCA.font;
      ctx.textBaseline = "middle";
      function write(text, x, y, align, color) {
        var width = ctx.measureText(text).width;
        var left = align === "right" ? x - width : (align === "center" ? x - width / 2 : x);
        ctx.fillStyle = SURFACE;
        ctx.fillRect(left - 3, y - 9, width + 6, 18);
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(text, left, y + 1);
      }
      if (only === null) {
        [0, end].forEach(function (i) {
          var items = [];
          chart.outcomes.forEach(function (o, d) {
            var point = drawn.getDatasetMeta(d).data[i];
            if (point && o.values[i] !== null) items.push({ x: point.x, y: point.y, text: WCA.fmt.pct(o.values[i]), color: textColors[o.key] });
          });
          spread(items, 17, area.top + 9, area.bottom - 9);
          items.forEach(function (item) { write(item.text, i === 0 ? item.x - 11 : item.x + 11, item.y, i === 0 ? "right" : "left", item.color); });
        });
      } else {
        var o = chart.outcomes[only], points = drawn.getDatasetMeta(only).data;
        var apart = points.length > 1 ? Math.abs(points[1].x - points[0].x) : 100;
        var every = apart >= 44 ? 1 : (apart >= 22 ? 2 : 3);
        points.forEach(function (point, i) {
          if (o.values[i] === null || ((end - i) % every !== 0 && i !== 0)) return;
          write(WCA.fmt.pct(o.values[i]), point.x, point.y - 17, "center", textColors[o.key]);
        });
      }
      ctx.restore();
    },
  };

  var ON_CHART = 46, ABOVE = 8, waiting = false;
  function placeKey(drawn) {
    var area = drawn.chartArea, padding = drawn.options.layout.padding;
    if (key.parentNode !== frame) frame.appendChild(key);
    key.classList.remove("above");
    var width = key.offsetWidth, height = key.offsetHeight;
    var right = area.right - 2, left = right - width, highest = Infinity;
    chart.outcomes.forEach(function (o, d) {
      drawn.getDatasetMeta(d).data.forEach(function (point) { if (point.x >= left - 30 && !isNaN(point.y)) highest = Math.min(highest, point.y); });
    });
    var tall = area.bottom - area.top, moved = ON_CHART - padding.top;
    var wouldBe = ON_CHART + (highest - area.top) * (tall - moved) / (tall || 1);
    var fits = left >= area.left + 40 && wouldBe - 15 >= height;
    if (fits) {
      key.style.left = left + "px";
      key.style.top = "0px";
      key.classList.add("placed");
    } else {
      key.classList.remove("placed");
      key.classList.add("above");
      key.style.left = key.style.top = "";
      frame.parentNode.insertBefore(key, frame);
    }
    var wanted = fits ? ON_CHART : ABOVE;
    if (padding.top !== wanted && !waiting) {
      waiting = true;
      requestAnimationFrame(function () { waiting = false; padding.top = wanted; drawn.update("none"); });
    }
  }

  var lines = new Chart(canvas, {
    type: "line",
    data: {
      datasets: chart.outcomes.map(function (o) {
        return lineSeries(o.label, o.values.map(function (value, i) { return { x: years[i], y: value }; }), colors[o.key]);
      }),
    },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: ON_CHART, right: 4 } },
      onResize: function (resized, size) {
        var x = resized.options.scales.x;
        x.min = years[0] - sides(size.width); x.max = years[end] + sides(size.width);
      },
      scales: {
        x: { type: "linear", min: years[0] - sides(frame.clientWidth), max: years[end] + sides(frame.clientWidth), grid: { display: false },
             afterBuildTicks: function (axis) { axis.ticks = years.map(function (year) { return { value: year }; }); },
             ticks: { maxRotation: 0, autoSkip: false,
                      callback: function (value) {
                        var room = (this.maxWidth || this.width || 0) / years.length;
                        return (room >= 38 || (years[end] - value) % 2 === 0) ? String(value) : null;
                      } } },
        y: { min: low, max: high, ticks: { stepSize: step, callback: pctTick } },
      },
      plugins: {
        tooltip: { callbacks: {
          title: function (items) { return String(items[0].parsed.x); },
          label: function (item) { return item.dataset.label + ": " + WCA.fmt.pct(item.parsed.y); },
        } },
      },
    },
    plugins: [valueLabels, hoverLine, { id: "placeKey", afterUpdate: placeKey }],
  });

  function show(d) {
    only = (only === d) ? null : d;
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === only ? "true" : "false"); });
    key.classList.toggle("one-on", only !== null);
    chart.outcomes.forEach(function (o, i) {
      var series = lines.data.datasets[i], color = (only === null || i === only) ? colors[o.key] : quiet;
      series.borderColor = series.backgroundColor = series.pointBackgroundColor = color;
      series.order = (i === only) ? 0 : 1;
    });
    if (!STILL) lines.options.animation = { duration: 450 };
    lines.update();
  }

  describe(canvas, chart.title + ". " + chart.outcomes.map(function (o) {
    return o.label + ": " + years.map(function (year, i) { return year + " " + WCA.fmt.pct(o.values[i]); }).join(", ");
  }).join(". ") + ".");
}

function drawUniversalPreK(data) {
  var chart = data.charts.s2_17_universal_pre_k;
  var card = document.getElementById("card-2-17");
  var pie = document.getElementById("pie-prek");
  var canvas = document.getElementById("chart-prek-trend"), frame = canvas.parentNode;
  var words = document.getElementById("note-prek-trend");
  var status = document.getElementById("prek-status");
  var years = chart.years, end = years.length - 1;
  var shown = end;

  function point(angle, r) {
    var a = angle * Math.PI / 180;
    return (r * Math.sin(a)).toFixed(2) + " " + (-r * Math.cos(a)).toFixed(2);
  }
  function slice(a0, a1) {
    return "M0 0L" + point(a0, 100) + "A100 100 0 " + (a1 - a0 > 180 ? 1 : 0) + " 1 " + point(a1, 100) + "Z";
  }
  pie.insertAdjacentHTML("afterbegin", '<svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">' +
    '<path class="pie-slice not"/><path class="pie-slice enrolled"/></svg>');
  var slices = { not: pie.querySelector(".pie-slice.not"), enrolled: pie.querySelector(".pie-slice.enrolled") };
  var labels = { not: pie.querySelector('.pie-label[data-slice="not"]'), enrolled: pie.querySelector('.pie-label[data-slice="enrolled"]') };
  labels.not.style.color = textOn(WCA.cssVar("--db-prek-not"));
  labels.enrolled.style.color = textOn(WCA.cssVar("--db-prek-enrolled"));
  function drawPie(notShare) {
    var turn = notShare / 100 * 360;
    slices.not.setAttribute("d", slice(0, turn));
    slices.enrolled.setAttribute("d", slice(turn, 360));
    [["not", turn / 2], ["enrolled", turn + (360 - turn) / 2]].forEach(function (pair) {
      var a = pair[1] * Math.PI / 180;
      labels[pair[0]].style.left = (50 + 27 * Math.sin(a)) + "%";
      labels[pair[0]].style.top = (50 - 27 * Math.cos(a)) + "%";
    });
  }
  var pieAt = 100 - years[shown].served_pct, stopPie = null;

  var values = years.map(function (year) { return year.children_served; });
  var STEP = 100;
  var base = Math.floor(Math.min.apply(null, values) / STEP) * STEP - STEP;
  var peak = Math.max.apply(null, values);
  var area = lineSeries("Children served", values, WCA.colors.blue);
  area.borderWidth = 0;
  area.fill = "start";
  area.backgroundColor = function (context) {
    var plot = context.chart.chartArea;
    if (!plot) return WCA.colors.green;
    var blend = context.chart.ctx.createLinearGradient(plot.left, 0, plot.right, 0);
    blend.addColorStop(0, WCA.colors.green);
    blend.addColorStop(1, WCA.colors.blue);
    return blend;
  };
  area.pointRadius = function (context) { return context.dataIndex === shown ? 6 : 0; };
  area.pointHoverRadius = 6;
  area.pointBackgroundColor = SURFACE;
  area.pointBorderColor = WCA.colors.ink;
  area.pointBorderWidth = 2.5;

  function placeWords(drawn) {
    if (!words) return;
    var plot = drawn.chartArea, points = drawn.getDatasetMeta(0).data;
    if (words.parentNode !== frame) frame.appendChild(words);
    words.classList.remove("above", "small");
    if (words.offsetWidth > plot.right - plot.left - 60) words.classList.add("small");
    var width = words.offsetWidth, height = words.offsetHeight;
    var left = plot.left + (plot.right - plot.left - width) / 2, top = plot.top;
    points.forEach(function (p) { if (p.x >= left - 20 && p.x <= left + width + 20) top = Math.max(top, p.y); });
    if (width <= plot.right - plot.left - 24 && plot.bottom - top >= height + 16) {
      words.style.left = left + "px";
      words.style.top = (top + (plot.bottom - top - height) / 2) + "px";
      words.classList.add("placed");
    } else {
      words.classList.remove("placed");
      words.classList.add("above");
      words.style.left = words.style.top = "";
      frame.parentNode.insertBefore(words, frame);
    }
  }

  var trend = new Chart(canvas, {
    type: "line",
    data: { labels: chart.school_years, datasets: [area] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 4, left: 42, right: 26 } },
      onClick: function (event, items) { if (items.length) show(items[0].index, true); },
      onHover: function (event, items) { event.native.target.style.cursor = items.length ? "pointer" : "default"; },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, padding: 4,
             color: function (context) { return context.tick && context.tick.value === shown ? WCA.colors.ink : WCA.colors.fine; },
             font: function (context) { return { size: 13, weight: context.tick && context.tick.value === shown ? "700" : "400" }; },
             callback: function (value, index) { return (index === 0 || index === end || index === shown) ? this.getLabelForValue(value) : null; } } },
        y: { display: false, min: base, max: peak + (peak - base) * 0.3 },
      },
      plugins: {
        pointWords: { size: 14, reach: "canvas", notes: values.map(function (value, i) {
          return { index: i, lines: [WCA.fmt.count(value)], side: i === 0 ? "left" : null };
        }) },
        tooltip: { callbacks: {
          title: function (items) { return "School year " + items[0].label; },
          label: function (item) { return [WCA.fmt.count(item.parsed.y) + " children in state-funded pre-K", "(three- and four-year-olds)"]; },
        } },
      },
    },
    plugins: [pointWords, { id: "placeWords", afterUpdate: placeWords }],
  });
  describe(canvas, "Children served in state-funded pre-K in Westchester's public school districts: " + years.map(function (year) {
    return WCA.fmt.count(year.children_served) + " in " + year.school_year;
  }).join(", ") + ".");

  function show(y, moving) {
    var year = years[y], to = 100 - year.served_pct;
    shown = y;
    refill(card, "charts.s2_17_universal_pre_k.latest.", year);
    if (stopPie) stopPie();
    stopPie = glide(moving ? pieAt : to, to, 500, function (at) { pieAt = at; drawPie(at); });
    trend.update("none");
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === y ? "true" : "false"); });
    describe(pie, "School year " + year.school_year + ": of " + WCA.fmt.count(year.eligible_four_year_olds) + " four-year-olds the state estimates were eligible, " +
      WCA.fmt.count(year.four_year_olds_served) + " (" + WCA.fmt.pct(year.served_pct) + ") were enrolled in state-funded pre-K.");
    slices.enrolled.tip = "<strong>Enrolled, " + plainText(year.school_year) + "</strong><br>" + WCA.fmt.count(year.four_year_olds_served) + " four-year-olds, " +
      WCA.fmt.pct(year.served_pct) + " of the " + WCA.fmt.count(year.eligible_four_year_olds) + " the state estimates were eligible";
    slices.not.tip = "<strong>Not enrolled, " + plainText(year.school_year) + "</strong><br>" + WCA.fmt.count(year.eligible_four_year_olds - year.four_year_olds_served) +
      " four-year-olds, " + WCA.fmt.pct(Math.round((100 - year.served_pct) * 10) / 10) + " of those eligible";
    if (moving) status.textContent = "Showing school year " + year.school_year + ".";
  }

  var lead = card.querySelector(".prek-lead");
  function reserveLead() {
    lead.style.minHeight = "";
    var tallest = 0;
    years.forEach(function (year) {
      refill(lead, "charts.s2_17_universal_pre_k.latest.", year);
      tallest = Math.max(tallest, lead.offsetHeight);
    });
    refill(lead, "charts.s2_17_universal_pre_k.latest.", years[shown]);
    lead.style.minHeight = tallest + "px";
  }

  var switcher = document.getElementById("prek-years");
  var buttons = years.map(function (year, y) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = year.school_year;
    button.addEventListener("click", function () { show(y, true); });
    switcher.appendChild(button);
    return button;
  });
  hoverTips(pie);
  show(shown, false);
  reserveLead();
  whenLayoutChanges(reserveLead, card);
}

function drawFourCommunities(data) {
  var chart = data.charts.s3_3_four_communities;
  var body = document.querySelector("#table-four-places tbody");
  var rows = chart.communities.map(function (c) {
    var row = document.createElement("tr");
    row.setAttribute("data-key", c.key);
    row.tabIndex = 0;
    row.innerHTML = '<th scope="row"></th><td></td><td></td><td class="rate"></td>';
    row.children[0].textContent = c.name;
    row.children[1].textContent = WCA.fmt.count(c.children);
    row.children[2].textContent = WCA.fmt.count(c.in_poverty);
    row.children[3].textContent = WCA.fmt.pct(c.rate);
    body.appendChild(row);
    return row;
  });
  var box = document.getElementById("map-four-places");
  loadGeography().then(function (outlines) {
    var map = drawCountyMap(box, outlines, chart.communities.map(function (c) {
      return { key: c.key, cousub: c.cousub, html: plainText(c.name),
               tip: "<strong>" + plainText(c.name) + "</strong><br>" + WCA.fmt.count(c.in_poverty) + " of " + WCA.fmt.count(c.children) +
                    " children 5-17 in poverty (" + WCA.fmt.pct(c.rate) + ")" };
    }));
    linkPlaces(box, map.items.concat(rows));
    describe(box, "Map of Westchester County with " + chart.communities.map(function (c) { return c.name; }).join(", ") + " highlighted.");
  }).catch(function (error) { console.error("Could not draw the map on page 3.3:", error); });
}

function drawHomelessRate(data) {
  var chart = data.charts.s3_4_homeless_rate;
  var canvas = document.getElementById("chart-homeless-rate"), frame = canvas.parentNode;
  var marked = { before: chart.before, low: chart.low, last: chart.last };
  var markedYears = [chart.before.year, chart.low.year, chart.last.year];
  var bandWords = document.getElementById("note-pandemic"), table = document.getElementById("table-homeless-counts");
  var box = document.getElementById("note-moratorium");
  var color = WCA.cssVar("--db-homeless-line"), orange = WCA.db.callout;
  var series = lineSeries("Homeless students per 1,000 enrolled", chart.rates, color);
  series.pointBackgroundColor = chart.years.map(function (year) { return markedYears.indexOf(year) >= 0 ? orange : color; });
  series.pointRadius = chart.years.map(function (year) { return markedYears.indexOf(year) >= 0 ? 7 : 5; });
  series.pointHoverRadius = 8;
  var top = Math.ceil(Math.max.apply(null, chart.rates) / 5) * 5;
  function narrow(c) { return c.width < 560; }

  function place(drawn) {
    var area = drawn.chartArea, x = drawn.scales.x;
    var points = drawn.getDatasetMeta(0).data;
    var line = points.map(function (point) { return { x: point.x, y: point.y }; });
    frame.classList.toggle("narrow", narrow(drawn));
    var from = x.getPixelForValue(chart.years.indexOf(PANDEMIC_YEARS[0])), to = x.getPixelForValue(chart.years.indexOf(PANDEMIC_YEARS[1]));
    bandWords.style.maxWidth = Math.max(80, to - from - 8) + "px";
    putNote(bandWords, (from + to) / 2 - bandWords.offsetWidth / 2, area.bottom - bandWords.offsetHeight - 8);
    Object.keys(marked).forEach(function (key) {
      var point = points[chart.years.indexOf(marked[key].year)];
      var word = frame.querySelector('.point-word[data-point="' + key + '"]');
      var label = frame.querySelector('.point-label[data-point="' + key + '"]');
      var ww = word.offsetWidth, wh = word.offsetHeight, lw = label.offsetWidth, lh = label.offsetHeight;
      function inside(left, width) { return Math.min(Math.max(left, area.left + 2), frame.clientWidth - width); }
      var lLeft = inside(point.x - lw / 2, lw), lTop = point.y + 12;
      var wLeft = inside(point.x - ww / 2, ww), wTop = point.y - 12 - wh;
      function crosses(left, top, width, height) { return coversLine(left + 1, top + 1, width - 2, height - 2, line); }
      if (crosses(lLeft, lTop, lw, lh)) { lTop = point.y - 12 - lh; wTop = lTop - 2 - wh; }
      if (crosses(wLeft, wTop, ww, wh)) {
        var moved = [point.x - 10 - ww, point.x + 10].some(function (left) {
          left = inside(left, ww);
          if (crosses(left, wTop, ww, wh)) return false;
          wLeft = left; return true;
        });
        if (!moved && lTop > point.y) { wLeft = inside(point.x - ww / 2, ww); wTop = lTop + lh + 2; }
      }
      putNote(word, wLeft, Math.max(0, wTop));
      putNote(label, lLeft, lTop);
      [[word, wLeft, ww], [label, lLeft, lw]].forEach(function (w) { w[0].classList.toggle("on-band", w[1] >= from - 1 && w[1] + w[2] <= to + 1); });
    });
    table.classList.remove("under");
    if (table.parentNode !== frame) frame.appendChild(table);
    var tLeft = area.left + 10, tTop = area.bottom - table.offsetHeight - 10, clear = true;
    points.forEach(function (point) {
      if (point.x >= tLeft - 10 && point.x <= tLeft + table.offsetWidth + 10 && point.y + 44 > tTop) clear = false;
    });
    frame.querySelectorAll(".point-label.placed, .band-words.placed").forEach(function (label) {
      if (label.offsetLeft < tLeft + table.offsetWidth + 6 && label.offsetLeft + label.offsetWidth > tLeft - 6 &&
          label.offsetTop + label.offsetHeight > tTop) clear = false;
    });
    if (clear && tTop > area.top) putNote(table, tLeft, tTop);
    else { table.classList.remove("placed"); table.classList.add("under"); table.style.left = table.style.top = ""; frame.parentNode.appendChild(table); }
    var at = x.getPixelForValue(chart.years.indexOf(MORATORIUM_YEAR));
    pointAt(box, at, canvas);
  }

  new Chart(canvas, {
    type: "line",
    data: { labels: chart.years, datasets: [series] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: function (c) { return { top: narrow(c.chart) ? 64 : 40, right: narrow(c.chart) ? 34 : 68, left: 4 }; } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, font: function (context) {
               return { size: context.chart.width < 420 ? 11 : 13, weight: markedYears.indexOf(chart.years[context.index]) >= 0 ? "700" : "400" }; },
               color: function (context) { return markedYears.indexOf(chart.years[context.index]) >= 0 ? WCA.colors.ink : WCA.colors.fine; } } },
        y: { min: 0, max: top, ticks: { stepSize: 5 } },
      },
      plugins: {
        yearBand: { from: PANDEMIC_YEARS[0], to: PANDEMIC_YEARS[1], color: WCA.cssVar("--db-pandemic"), over: true },
        tooltip: { callbacks: {
          title: function (items) { return "School year " + chart.school_years[items[0].dataIndex]; },
          label: function (item) { var i = item.dataIndex;
            return [chart.rates[i].toFixed(1) + " homeless students per 1,000 enrolled",
                    WCA.fmt.count(chart.counts[i]) + " students identified as homeless"]; },
        } },
      },
    },
    plugins: [yearBand, hoverLine, { id: "placeWords", afterUpdate: function (drawn) { requestAnimationFrame(function () { place(drawn); }); } }],
  });
  describe(canvas, chart.title + ". " + chart.years.map(function (year, i) { return year + ": " + chart.rates[i].toFixed(1); }).join(", ") + ".");
}

function drawLivingSituations(data) {
  var chart = data.charts.s3_5_living_situations;
  chart.situations.forEach(function (s) {
    var row = document.querySelector('#table-living tr[data-key="' + s.key + '"]');
    if (!row) return;
    row.classList.toggle("rising", s.rising);
    row.classList.toggle("falling", !s.rising);
    row.querySelector(".js-change").textContent = (s.change > 0 ? "+" : "") + WCA.fmt.count(s.change).replace("-", "−");
    row.querySelector(".js-change-pct").innerHTML = '<span class="pct-cell"><span class="arrow" aria-hidden="true"></span><span>' +
      (s.change_pct > 0 ? "+" : "") + s.change_pct.toFixed(1).replace("-", "−") + "%</span></span>";
  });
  labelCells(document.getElementById("table-living"));
}

function drawHomelessByRace(data) {
  var chart = data.charts.s3_6_homeless_by_race;
  var canvas = document.getElementById("chart-homeless-race");
  var top = Math.ceil(Math.max.apply(null, chart.groups.map(function (g) { return Math.max(g.first, g.last); })) / 20) * 20;
  var NARROW = 420;
  new Chart(canvas, {
    type: "bar",
    data: {
      labels: chart.groups.map(function (g) { return g.label; }),
      datasets: chart.years.map(function (year, y) {
        return {
          label: String(year),
          data: chart.groups.map(function (g) { return y === 0 ? g.first : g.last; }),
          backgroundColor: chart.groups.map(function (g) { return y === 0 ? WCA.db.race[g.key].light : WCA.db.race[g.key].full; }),
        };
      }),
    },
    options: {
      datasets: { bar: { barPercentage: 0.94, categoryPercentage: 0.74, maxBarThickness: 50 } },
      layout: { padding: { top: 56 } },
      scales: {
        x: { grid: { display: false }, ticks: { color: WCA.colors.ink, maxRotation: 0, autoSkip: false, padding: 22,
             font: function (context) { var w = context.chart.width; return { size: w < NARROW ? 10.5 : (w < 600 ? 12 : 13), weight: "600" }; },
             callback: function (value) { var label = this.getLabelForValue(value); return wrap(label, this.chart.width < 600 ? 9 : 16); } } },
        y: { beginAtZero: true, max: top, ticks: { stepSize: 20 } },
      },
      plugins: {
        yearsUnderBars: { on: true },
        barNotes: { size: 12, narrow: NARROW, narrowSize: 11, text: function (d, i) { return (d === 0 ? chart.groups[i].first : chart.groups[i].last).toFixed(1); } },
        changeMarks: { changes: chart.groups.map(function (g) { return g.change; }),
                       up: WCA.cssVar("--db-change-up"), down: WCA.cssVar("--db-change-down"),
                       upText: WCA.db.calloutText, downText: WCA.colors.fine },
        tooltip: { callbacks: {
          title: function (items) { return chart.groups[items[0].dataIndex].label + ", " + chart.years[items[0].datasetIndex]; },
          label: function (item) { var g = chart.groups[item.dataIndex], y = item.datasetIndex;
            return [(y === 0 ? g.first : g.last).toFixed(1) + " homeless students per 1,000 enrolled",
                    WCA.fmt.count(g.counts[y]) + " students identified as homeless"]; },
        } },
      },
    },
    plugins: [{ id: "narrowBars", beforeUpdate: function (c) { c.options.datasets.bar.categoryPercentage = c.width < NARROW ? 0.92 : 0.74; } },
              yearsUnderBars, barNotes, changeMarks],
  });
  describe(canvas, chart.title + ". " + chart.groups.map(function (g) {
    return g.label + ": " + g.first.toFixed(1) + " in " + chart.years[0] + ", " + g.last.toFixed(1) + " in " + chart.years[1];
  }).join("; ") + ".");
}

function drawGraduationAndCities(data) {
  var chart = data.charts.s3_7_graduation_and_cities;
  var bars = document.getElementById("bars-graduation");
  bars.querySelector(".tb-grid").innerHTML = GRADUATION_SCALE_STEPS.map(function (v) {
    return '<span style="bottom:' + v + '%"></span><b style="bottom:' + v + '%">' + v + "%</b>";
  }).join("");
  [["all", chart.graduation.all, "All students"], ["homeless", chart.graduation.homeless, "Students experiencing homelessness"]].forEach(function (b) {
    var col = bars.querySelector('.tb-col[data-key="' + b[0] + '"]');
    col.style.setProperty("--v", b[1]);
    col.querySelector(".tb-bar").tip = "<strong>" + b[2] + "</strong><br>" + WCA.fmt.pct(b[1]) + " graduated in 4 years (class of " + chart.graduation.class_year + ")";
  });
  hoverTips(bars);
  describe(bars, "Graduation in four years, class of " + chart.graduation.class_year + ": all students " + WCA.fmt.pct(chart.graduation.all, 0) +
    ", students experiencing homelessness " + WCA.fmt.pct(chart.graduation.homeless, 0) + ".");
  var box = document.getElementById("map-homeless-cities");
  loadGeography().then(function (outlines) {
    var map = drawCountyMap(box, outlines, chart.cities.map(function (c) {
      return { key: c.key, cousub: c.cousub, html: plainText(c.name) + "<strong>" + WCA.fmt.count(c.count) + "</strong>",
               tip: "<strong>" + plainText(c.name) + "</strong><br>" + WCA.fmt.count(c.count) + " students identified as homeless, " + chart.cities_school_year };
    }));
    linkPlaces(box, map.items);
    describe(box, "Map of Westchester County. Students experiencing homelessness, " + chart.cities_school_year + ": " +
      chart.cities.map(function (c) { return c.name + " " + WCA.fmt.count(c.count); }).join(", ") + ".");
  }).catch(function (error) { console.error("Could not draw the map on page 3.7:", error); });
}

function drawAbuseFindings(data) {
  var chart = data.charts.s3_9_abuse_findings;
  var canvas = document.getElementById("chart-abuse"), frame = canvas.parentNode;
  var circle = document.getElementById("circle-abuse"), note = document.getElementById("note-standard");
  var dark = WCA.cssVar("--db-abuse"), pale = WCA.cssVar("--db-abuse-before"), band = WCA.cssVar("--db-abuse-band");
  var s = chart.years.indexOf(chart.standard.year), end = chart.years.length - 1;
  var series = lineSeries("Share of reports substantiated", chart.rates, dark);
  series.borderWidth = 4;
  series.segment = { borderColor: function (part) { return part.p1DataIndex <= s ? pale : dark; } };
  series.pointRadius = chart.years.map(function (y, i) { return i === 0 || i === s || i === end ? 6 : 0; });
  series.pointBackgroundColor = chart.years.map(function (y, i) { return i < s ? pale : dark; });
  series.pointHoverRadius = 6;
  var top = Math.ceil(Math.max.apply(null, chart.rates) / 5) * 5;
  var LOW_SIZE = 13, LAST_SIZE = 17;
  var LOW_SHIFT = -10;
  var aboveAt = null;

  function place(drawn) {
    var area = drawn.chartArea, x = drawn.scales.x, y = drawn.scales.y;
    var points = drawn.getDatasetMeta(0).data;
    if (circle.classList.contains("above") && aboveAt !== drawn.width) {
      aboveAt = drawn.width;
      circle.classList.remove("above", "placed");
      frame.insertBefore(circle, note);
      requestAnimationFrame(function () { drawn.resize(); drawn.update("none"); });
      return;
    }
    if (circle.parentNode !== frame) frame.insertBefore(circle, note);
    circle.classList.remove("above");
    var right = x.getPixelForValue(s) - 12, topEdge = 2, size = 0;
    for (var tryout = ABUSE_CIRCLE.most; tryout >= ABUSE_CIRCLE.least; tryout -= 2) {
      var left = right - tryout, bottom = topEdge + tryout, clear = left >= area.left + 40;
      points.forEach(function (point) {
        if (point.x < left - 12 || point.x > right + 12) return;
        var dx = Math.max(left + tryout / 2 - point.x, point.x - (left + tryout / 2), 0);
        if (point.y - 12 < bottom - (tryout / 2 - Math.sqrt(Math.max(tryout * tryout / 4 - Math.min(dx, tryout / 2) * Math.min(dx, tryout / 2), 0)))) clear = false;
      });
      if (clear) { size = tryout; break; }
    }
    if (size) {
      circle.style.setProperty("--circle", size + "px");
      putNote(circle, right - size, topEdge);
    } else {
      aboveAt = drawn.width;
      circle.classList.remove("placed"); circle.classList.add("above"); circle.style.removeProperty("--circle");
      circle.style.left = circle.style.top = ""; frame.parentNode.insertBefore(circle, frame);
    }
    var low = points[s], ctx = drawn.ctx;
    ctx.save(); ctx.font = "700 " + LOW_SIZE + "px " + WCA.font;
    var valueWidth = ctx.measureText(WCA.fmt.pct(chart.standard.rate)).width;
    ctx.restore();
    var valueBottom = low.y + 12 + LOW_SIZE * 1.25 + 2, valueLeft = low.x + 6 + LOW_SHIFT - valueWidth - 3;
    var noteLeft = Math.max(area.left + 4, x.getPixelForValue(s) - note.offsetWidth - 2);
    var noteTop = y.getPixelForValue(top * 0.14) - note.offsetHeight / 2;
    if (noteTop < valueBottom + 4 && noteLeft + note.offsetWidth > valueLeft) {
      if (valueBottom + 4 + note.offsetHeight <= area.bottom - 2) noteTop = valueBottom + 4;
      else noteLeft = Math.max(area.left + 4, valueLeft - 4 - note.offsetWidth);
    }
    putNote(note, noteLeft, noteTop);
  }

  new Chart(canvas, {
    type: "line",
    data: { labels: chart.years, datasets: [series] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 30, right: 26 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false,
             callback: function (value) { var year = chart.years[value]; return year % 5 === 0 ? String(year) : null; } } },
        y: { min: 0, max: top, afterBuildTicks: function (axis) { axis.ticks = axis.ticks.filter(function (t) { return t.value % 10 === 0; }); },
             ticks: { stepSize: 10, callback: pctTick } },
      },
      plugins: {
        yearBand: { from: chart.standard.year, to: chart.last.year, color: band, over: false, pad: 14 },
        pointWords: { notes: [
          { index: 0, lines: [WCA.fmt.pct(chart.first.rate_whole, 0)], size: 13 },
          { index: s, lines: [WCA.fmt.pct(chart.standard.rate)], size: LOW_SIZE, place: "below", side: "left", dx: LOW_SHIFT },
          { index: end, lines: [WCA.fmt.pct(chart.last.rate)], size: LAST_SIZE, side: "left", color: dark, patch: band },
        ] },
        tooltip: { callbacks: {
          title: function (items) { return String(items[0].label); },
          label: function (item) { return WCA.fmt.pct(item.parsed.y) + " of reports substantiated"; },
        } },
      },
    },
    plugins: [yearBand, pointWords, hoverLine, { id: "placeWords", afterUpdate: function (drawn) { requestAnimationFrame(function () { place(drawn); }); } }],
  });
  describe(canvas, chart.title + ". " + chart.years.map(function (year, i) { return year + ": " + chart.rates[i].toFixed(1) + "%"; }).join(", ") + ".");
}

function drawDomesticViolence(data) {
  var chart = data.charts.s3_10_domestic_violence;
  var canvas = document.getElementById("chart-dv"), frame = canvas.parentNode;
  var colors = { partner: WCA.cssVar("--db-partner"), family: WCA.cssVar("--db-family") };
  var text = { partner: colors.partner, family: WCA.cssVar("--db-family-text") };
  var band = WCA.cssVar("--db-dv-band");
  var series = [lineSeries("Intimate partner", chart.partner, colors.partner), lineSeries("Other family", chart.family, colors.family)];
  var end = chart.years.length - 1;
  var top = Math.ceil(Math.max.apply(null, chart.partner) / 500) * 500;
  var END_SIZE = 16;
  new Chart(canvas, {
    type: "line",
    data: { labels: chart.years, datasets: series },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 26, right: 10 } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, callback: yearTicks(1), font: function (context) {
               return { size: 13, weight: chart.years[context.index] >= chart.from_year ? "700" : "400" }; } } },
        y: { min: 0, max: top, ticks: { stepSize: 500, callback: function (v) { return WCA.fmt.count(v); } } },
      },
      plugins: {
        yearBand: { from: chart.from_year, to: chart.last.year, color: band, over: false, pad: 14 },
        pointWords: { notes: [
          { dataset: 0, index: end, lines: [WCA.fmt.count(chart.last.partner)], size: END_SIZE, side: "left", color: text.partner, patch: band },
          { dataset: 1, index: end, lines: [WCA.fmt.count(chart.last.family)], size: END_SIZE, side: "left", color: text.family, patch: band },
        ] },
        tooltip: { callbacks: {
          title: function (items) { return String(items[0].label); },
          label: function (item) { return item.dataset.label + ": " + WCA.fmt.count(item.parsed.y) + " victims"; },
        } },
      },
    },
    plugins: [yearBand, pointWords, hoverLine, { id: "placeNames", afterUpdate: function (drawn) {
      requestAnimationFrame(function () { placeNames(drawn); }); } }],
  });

  var key = document.getElementById("legend-dv");
  WCA.legend(key, ["partner", "family"].map(function (k) {
    var parts = frame.querySelectorAll('.line-name[data-series="' + k + '"] > span');
    return { label: Array.prototype.map.call(parts, function (p) { return p.textContent; }).join(" "), color: colors[k] };
  }));
  function placeNames(drawn) {
    placeLineNames(drawn, frame, [{ key: "partner" }, { key: "family" }], text, 16);
    var lines = [0, 1].map(function (d) { return drawn.getDatasetMeta(d).data.map(function (p) { return { x: p.x, y: p.y }; }); });
    var ctx = drawn.ctx;
    ctx.save();
    ctx.font = "700 " + END_SIZE + "px " + WCA.font;
    var ends = [chart.last.partner, chart.last.family].map(function (value, d) {
      var point = lines[d][end], width = ctx.measureText(WCA.fmt.count(value)).width;
      return { left: point.x + 3 - width, top: point.y - 12 - END_SIZE * 1.25 - 1, right: point.x + 9, bottom: point.y - 11 };
    });
    ctx.restore();
    var names = frame.querySelectorAll(".line-name");
    var crowded = Array.prototype.some.call(names, function (name) {
      var left = name.offsetLeft + 3, top = name.offsetTop + 3, width = name.offsetWidth - 6, height = name.offsetHeight - 6;
      return lines.some(function (line) { return coversLine(left, top, width, height, line); }) ||
        ends.some(function (e) { return left < e.right && left + width > e.left && top < e.bottom && top + height > e.top; });
    });
    names.forEach(function (name) { name.classList.toggle("placed", !crowded); });
    if (key.hidden !== !crowded) key.hidden = !crowded;
  }
  describe(canvas, chart.title + ". Intimate partner: " + chart.years.map(function (year, i) { return year + " " + chart.partner[i]; }).join(", ") +
    ". Other family: " + chart.years.map(function (year, i) { return year + " " + chart.family[i]; }).join(", ") + ".");
}

function drawFosterCare(data) {
  var chart = data.charts.s3_11_foster_care;
  var canvas = document.getElementById("chart-foster"), frame = canvas.parentNode;
  var notes = document.getElementById("notes-foster");
  var hues = { relative: WCA.cssVar("--db-relative"), foster: WCA.cssVar("--db-foster"), congregate: WCA.cssVar("--db-congregate") };
  var names = {}, heads = {};
  frame.querySelectorAll(".seg-head").forEach(function (span) {
    var key = span.getAttribute("data-key");
    heads[key] = span;
    names[key] = span.textContent.replace(/\s+/g, " ").replace("- ", "-").trim();
  });
  var HEADS_ROOM = 58;

  function place(drawn) {
    var last = chart.years.length - 1, area = drawn.chartArea;
    notes.style.marginLeft = area.left + "px";
    chart.settings.forEach(function (s, d) {
      var first = drawn.getDatasetMeta(d).data[0].getProps(["x", "base", "y", "height"], true);
      var head = heads[s.key];
      if (head) {
        var half = head.offsetWidth / 2, middle = (first.x + first.base) / 2;
        putNote(head, Math.min(Math.max(middle, area.left + half), drawn.width - half) - half, first.y - first.height / 2 - 6 - head.offsetHeight);
      }
      var box = notes.querySelector('.pointer-box[data-key="' + s.key + '"]');
      if (box) {
        var latest = drawn.getDatasetMeta(d).data[last].getProps(["x", "base"], true);
        pointAt(box, (latest.x + latest.base) / 2, canvas, true);
      }
    });
  }

  new Chart(canvas, {
    type: "bar",
    data: {
      labels: chart.years.map(String),
      datasets: chart.settings.map(function (s, d) {
        return { label: names[s.key] || s.key, data: s.shares, backgroundColor: hues[s.key], borderRadius: 0, borderSkipped: false,
                 borderColor: SURFACE, borderWidth: { top: 0, bottom: 0, left: 0, right: d < chart.settings.length - 1 ? 2 : 0 } };
      }),
    },
    options: {
      indexAxis: "y",
      datasets: { bar: { barPercentage: 0.84, categoryPercentage: 1 } },
      layout: { padding: { top: HEADS_ROOM, bottom: 2 } },
      scales: {
        x: { stacked: true, min: 0, max: 100, display: false },
        y: { stacked: true, grid: { display: false }, ticks: { font: { size: 13, weight: "700" }, color: WCA.colors.ink } },
      },
      plugins: {
        valuesInParts: { format: function (v) { return v.toFixed(1) + "%"; }, size: 15 },
        tooltip: { callbacks: {
          title: function (items) { return items[0].label; },
          label: function (item) { var s = chart.settings[item.datasetIndex];
            return item.dataset.label + ": " + s.shares[item.dataIndex].toFixed(1) + "% (" + WCA.fmt.count(s.days[item.dataIndex]) + " days)"; },
        } },
      },
    },
    plugins: [valuesInParts, { id: "placeHeads", afterUpdate: function (drawn) { requestAnimationFrame(function () { place(drawn); }); } }],
  });
  describe(canvas, chart.title + ". " + chart.years.map(function (year, k) {
    return year + ": " + chart.settings.map(function (s) { return (names[s.key] || s.key) + " " + s.shares[k].toFixed(1) + "%"; }).join(", ");
  }).join("; ") + ".");
}

function drawSelfHarm(data) {
  var chart = data.charts.s3_12_self_harm;
  var box = document.getElementById("bars-self-harm");
  var largest = Math.max.apply(null, chart.groups.map(function (g) { return g.visits; }));
  var scaleTop = Math.ceil(largest * 1.02 / SELF_HARM_STEP) * SELF_HARM_STEP;
  var bars = makeBars(box, chart.groups.map(function (g) {
    return { key: g.label, label: g.label, value: g.visits, text: WCA.fmt.count(g.visits), focus: g.label === chart.focus.label,
             tip: "<strong>Ages " + plainText(g.label) + "</strong><br>" + WCA.fmt.count(g.visits) + " visits, " +
                  WCA.fmt.pct(g.visits / chart.total * 100) + " of " + WCA.fmt.count(chart.total) };
  }), { max: scaleTop, step: SELF_HARM_STEP, axis: true, tick: function (v) { return WCA.fmt.count(v); } });
  var circle = document.getElementById("circle-self-harm"), help = document.getElementById("circle-988");
  var line = document.createElement("span");
  line.className = "hb-pointer";
  box.appendChild(line);
  var BIG = 176, SMALL = 150;
  var OVERLAP = 12, CLEAR = 8, APART = 8;

  function place() {
    box.classList.remove("circles-under");
    circle.style.setProperty("--circle", BIG + "px");
    help.style.setProperty("--circle", SMALL + "px");
    var track = bars.rows[chart.focus.label].querySelector(".hb-track");
    var boxRect = box.getBoundingClientRect(), trackRect = track.getBoundingClientRect();
    var rowsBottom = bars.list.getBoundingClientRect().bottom - boxRect.top;
    var others = chart.groups.filter(function (g) { return g.label !== chart.focus.label; });
    var longest = Math.max.apply(null, others.map(function (g) { return g.visits; })) / bars.max * trackRect.width;
    var free = trackRect.width - longest - 28;
    var barMiddle = trackRect.top - boxRect.top + track.offsetHeight / 2;
    var cTop = trackRect.bottom - boxRect.top + 18, cy = cTop + BIG / 2;
    var hx = box.clientWidth - 2 - SMALL / 2;
    var c = circle.getBoundingClientRect(), w = circle.querySelector("span").getBoundingClientRect();
    var words = { l: w.left - (c.left + c.width / 2), r: w.right - (c.left + c.width / 2), t: w.top - (c.top + c.height / 2), b: w.bottom - (c.top + c.height / 2) };
    var between = BIG / 2 + SMALL / 2 - OVERLAP, spot = null;
    for (var angle = 20; angle <= 80 && !spot; angle += 2) {
      var dx = between * Math.cos(angle * Math.PI / 180), dy = between * Math.sin(angle * Math.PI / 180);
      var nearX = Math.max(words.l, Math.min(dx, words.r)), nearY = Math.max(words.t, Math.min(dy, words.b));
      if (Math.hypot(dx - nearX, dy - nearY) - SMALL / 2 < CLEAR) continue;
      if (BIG / 2 + dx + SMALL / 2 + 4 <= free && cy + dy + SMALL / 2 <= rowsBottom - 2) spot = { dx: dx, dy: dy };
      break;
    }
    if (!spot && BIG + APART + SMALL + 4 <= free && cy + BIG / 2 <= rowsBottom - 2) {
      spot = { dx: BIG / 2 + APART + SMALL / 2, dy: Math.max(0, Math.min(30, rowsBottom - 2 - SMALL / 2 - cy)) };
    }
    box.classList.toggle("circles-under", !spot);
    [circle, help].forEach(function (el) { el.classList.toggle("placed", !!spot); });
    line.hidden = !spot;
    if (!spot) { circle.style.cssText = help.style.cssText = ""; return; }
    var cx = hx - spot.dx;
    circle.style.left = (cx - BIG / 2) + "px"; circle.style.top = cTop + "px";
    help.style.left = (hx - SMALL / 2) + "px"; help.style.top = (cy + spot.dy - SMALL / 2) + "px";
    line.style.left = (cx - 1) + "px";
    line.style.top = barMiddle + "px";
    line.style.height = (cTop - barMiddle) + "px";
  }
  place();
  whenLayoutChanges(place, box);
  describe(box, chart.title + ". " + chart.groups.map(function (g) { return "Ages " + g.label + ": " + g.visits; }).join(", ") + ".");
}

function drawWeightAndDisadvantage(data) {
  var chart = data.charts.s3_13_weight_and_disadvantage;
  var canvas = document.getElementById("chart-weight"), frame = canvas.parentNode;
  var key = document.getElementById("key-weight");
  var dot = WCA.cssVar("--db-district-dot"), ends = WCA.cssVar("--db-district-ends"), quiet = WCA.cssVar("--db-quiet");
  var focus = null;
  var points = chart.districts.map(function (d) { return { x: d.econ, y: d.weight }; });
  function isEnd(i) { var c = chart.districts[i].code; return c === chart.lowest.code || c === chart.highest.code; }
  var lowX = Math.min.apply(null, points.map(function (p) { return p.x; })), highX = Math.max.apply(null, points.map(function (p) { return p.x; }));
  var xMax = Math.ceil(highX + 2), yMin = Math.min(15, Math.floor(Math.min.apply(null, points.map(function (p) { return p.y; })) - 1));
  var yMax = Math.max(40, Math.ceil(Math.max.apply(null, points.map(function (p) { return p.y; })) / 5) * 5);
  var fit = [{ x: lowX - 2, y: chart.fit.intercept + chart.fit.slope * (lowX - 2) }, { x: highX - 2, y: chart.fit.intercept + chart.fit.slope * (highX - 2) }];

  function placeKey(drawn) {
    var area = drawn.chartArea, x = drawn.scales.x, y = drawn.scales.y;
    if (key.parentNode !== frame) frame.appendChild(key);
    key.classList.remove("above");
    var tries = drawn.width < SCATTER_KEY_ON_CHART_FROM ? [] : [20.5, 19, 27, 24.5], placed = false;
    var dots = points.map(function (p) { return { x: x.getPixelForValue(p.x), y: y.getPixelForValue(p.y) }; });
    for (var t = 0; t < tries.length && !placed; t++) {
      var left = area.right - key.offsetWidth - 10, top = y.getPixelForValue(tries[t]);
      var clash = dots.some(function (p) {
        return p.x > left - 10 && p.x < left + key.offsetWidth + 10 && p.y > top - 10 && p.y < top + key.offsetHeight + 10;
      });
      if (!clash && top + key.offsetHeight < area.bottom && left > area.left) { putNote(key, left, top); placed = true; }
    }
    if (!placed) { key.classList.remove("placed"); key.classList.add("above"); key.style.left = key.style.top = ""; frame.parentNode.insertBefore(key, frame); }
    drawn.$keyBox = placed ? { left: key.offsetLeft, top: key.offsetTop, right: key.offsetLeft + key.offsetWidth, bottom: key.offsetTop + key.offsetHeight } : null;
  }

  var scatter = new Chart(canvas, {
    type: "scatter",
    data: { datasets: [
      { label: "Districts", data: points,
        pointRadius: function (c) { return focus === c.dataIndex ? 10 : 7; },
        pointHoverRadius: function (c) { return focus === c.dataIndex ? 10 : 7; },
        pointBackgroundColor: function (c) { return focus !== null && focus !== c.dataIndex ? quiet : (isEnd(c.dataIndex) ? ends : dot); },
        pointBorderColor: SURFACE, pointBorderWidth: 1.5 },
      { type: "line", label: "Line of best fit", data: fit, borderColor: quiet, borderWidth: 4, borderDash: [0.1, 7],
        borderCapStyle: "round", pointRadius: 0, pointHoverRadius: 0, order: 2 },
    ] },
    options: {
      layout: { padding: { top: 8, right: 14 } },
      interaction: { mode: "nearest", intersect: true },
      onHover: function (event, active) {
        var hit = active.filter(function (a) { return a.datasetIndex === 0; });
        var next = hit.length ? hit[0].index : null;
        event.native.target.style.cursor = next === null ? "default" : "pointer";
        if (next !== focus) { focus = next; scatter.update("none"); }
      },
      scales: {
        x: { type: "linear", min: 0, max: xMax, title: { display: true, text: frame.getAttribute("data-x-title") || "", font: { size: 13, weight: "700" }, color: WCA.colors.ink },
             afterBuildTicks: function (axis) { axis.ticks = axis.ticks.filter(function (t) { return t.value > 0 && t.value % 10 === 0; }); },
             ticks: { stepSize: 10, callback: function (v) { return v + "%"; } }, grid: { color: GRID } },
        y: { min: yMin - 0.6, max: yMax, title: { display: true, text: wrap(frame.getAttribute("data-y-title") || "", 34), font: { size: 13, weight: "700" }, color: WCA.colors.ink },
             afterBuildTicks: function (axis) { var t = []; for (var v = Math.ceil(yMin / 5) * 5; v <= yMax; v += 5) t.push({ value: v }); axis.ticks = t; },
             ticks: { callback: pctTick } },
      },
      plugins: {
        districtNames: { names: chart.districts.map(function (d) { return d.name; }), sides: SCATTER_NAME_SIDES, spots: SCATTER_NAME_SPOTS,
                         ends: chart.districts.map(function (d, i) { return isEnd(i) ? i : -1; }).filter(function (i) { return i >= 0; }),
                         focus: function () { return focus; } },
        tooltip: { filter: function (item) { return item.datasetIndex === 0; }, callbacks: {
          title: function (items) { return chart.districts[items[0].dataIndex].name; },
          label: function (item) { var d = chart.districts[item.dataIndex];
            return [WCA.fmt.pct(d.weight) + " of students overweight or obese", WCA.fmt.pct(d.econ) + " economically disadvantaged"]; },
        } },
      },
    },
    plugins: [{ id: "placeKey", afterLayout: function (drawn) { placeKey(drawn); } }, districtNames,
              { id: "xTitleLines", beforeUpdate: function (c) {
                  var words = frame.getAttribute("data-x-title") || "";
                  c.options.scales.x.title.text = c.width < 560 ? wrap(words, 30) : words; } }],
  });
  canvas.addEventListener("mouseleave", function () { if (focus !== null) { focus = null; scatter.update("none"); } });
  describe(canvas, chart.title + ". " + chart.districts.map(function (d) { return d.name + ": " + d.weight + "% overweight or obese, " + d.econ + "% disadvantaged"; }).join("; ") + ".");
}

function drawScoresByDistrict(data) {
  var chart = data.charts.s3_15_scores_by_district;
  var rowsBox = document.getElementById("score-rows"), menu = document.getElementById("score-add");
  var status = document.getElementById("score-status");
  var keys = {};
  document.querySelectorAll("#chart-scores .sc-key").forEach(function (k) { keys[k.getAttribute("data-measure")] = k; });
  var added = null;

  function makeRow(d, isAdded) {
    var row = document.createElement("div");
    row.className = "sc-row" + (isAdded ? " added" : "");
    row.setAttribute("data-code", d.code);
    row.innerHTML = '<div class="sc-who"><strong></strong><span></span></div><div class="sc-bars">' +
      '<div class="sc-track ela"><span class="sc-bar"><b></b></span></div><div class="sc-track ap"><span class="sc-bar"><b></b></span></div></div>';
    row.querySelector(".sc-who strong").textContent = d.label || d.name;
    row.querySelector(".sc-who span").textContent = d.econ_whole + "% Disadvantaged";
    [["ela", d.ela, "English, grades 3-8 proficient"], ["ap", d.ap, "AP exams scored 3 or higher"]].forEach(function (m) {
      var track = row.querySelector(".sc-track." + m[0]);
      track.style.setProperty("--v", m[1]);
      track.querySelector("b").textContent = m[1].toFixed(1) + "%";
      track.tip = "<strong>" + plainText(d.label || d.name) + "</strong><br>" + m[2] + ": " + WCA.fmt.pct(m[1]);
    });
    if (isAdded) {
      var remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove " + (d.label || d.name) + " from the chart");
      remove.addEventListener("click", function () { menu.value = ""; addDistrict(null); });
      row.querySelector(".sc-who").appendChild(remove);
    }
    return row;
  }
  chart.districts.forEach(function (d, i) {
    var row = makeRow(d, false);
    if (i === 0) {
      row.classList.add("keyed");
      ["ela", "ap"].forEach(function (m) { var k = keys[m]; if (k) { k.hidden = false; row.querySelector(".sc-track." + m).appendChild(k); } });
    }
    rowsBox.appendChild(row);
  });
  hoverTips(rowsBox);

  function grow(row, opening, done) {
    if (STILL) { if (done) done(); return; }
    var full = row.getBoundingClientRect().height;
    row.style.minHeight = "0px";
    row.style.maxHeight = (opening ? 0 : full) + "px";
    row.style.transition = "max-height 0.45s ease";
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { row.style.maxHeight = (opening ? full : 0) + "px"; });
    });
    setTimeout(function () { row.style.maxHeight = row.style.minHeight = row.style.transition = ""; if (done) done(); }, 480);
  }

  function addDistrict(code) {
    if (added) { var old = added; added = null; grow(old, false, function () { old.remove(); }); }
    if (!code) { status.textContent = "Showing the Bulletin's five districts."; return; }
    var d = chart.all.filter(function (x) { return x.code === code; })[0];
    var already = rowsBox.querySelector('.sc-row[data-code="' + code + '"]:not(.added)');
    if (already) { already.classList.add("flash"); setTimeout(function () { already.classList.remove("flash"); }, 1200);
                   status.textContent = d.name + " is already on the chart."; return; }
    var row = makeRow(d, true);
    var next = Array.prototype.filter.call(rowsBox.querySelectorAll(".sc-row:not(.added)"), function (r) {
      var other = chart.all.filter(function (x) { return x.code === r.getAttribute("data-code"); })[0];
      return other && other.econ < d.econ;
    })[0];
    rowsBox.insertBefore(row, next || null);
    added = row;
    grow(row, true);
    status.textContent = "Added " + d.name + ": " + d.econ_whole + "% disadvantaged, English " + WCA.fmt.pct(d.ela) + ", AP " + WCA.fmt.pct(d.ap) + ".";
  }
  chart.all.forEach(function (d) {
    var option = document.createElement("option");
    option.value = d.code;
    option.textContent = d.name + " (" + d.econ_whole + "% disadvantaged)";
    menu.appendChild(option);
  });
  menu.addEventListener("change", function () { addDistrict(menu.value || null); });
  describe(rowsBox, chart.title + ". " + chart.districts.map(function (d) {
    return d.label + ", " + d.econ_whole + "% disadvantaged: English " + WCA.fmt.pct(d.ela) + ", AP " + WCA.fmt.pct(d.ap);
  }).join("; ") + ".");
}

function drawTestGap(data) {
  var chart = data.charts.s3_16_test_gap;
  var canvas = document.getElementById("chart-gap"), frame = canvas.parentNode;
  var secure = WCA.db.econ.secure, poor = WCA.db.econ.disadvantaged;
  var text = { secure: secure, disadvantaged: WCA.db.tealText };
  var labels = chart.measures.map(function (m) { return (GAP_MEASURE_NAMES[m.key] || [m.key]).concat([m.period]); });
  var top = series("Economically secure", "secure", secure), bottom = series("Economically disadvantaged", "disadvantaged", poor);
  function series(label, key, color) {
    var s = lineSeries(label, chart.measures.map(function (m) { return m[key]; }), color);
    s.borderWidth = 4; s.pointRadius = 6; s.pointHoverRadius = 7; s.pointBorderWidth = 0;
    return s;
  }
  top.fill = "+1";
  top.backgroundColor = WCA.db.gapBand;
  var values = chart.measures.map(function (m) { return m.secure; }).concat(chart.measures.map(function (m) { return m.disadvantaged; }));
  var low = Math.floor((Math.min.apply(null, values) - 11) / 5) * 5, high = Math.ceil((Math.max.apply(null, values) + 8) / 5) * 5;
  var VALUE_SIZE = 14;

  var key = document.getElementById("legend-gap");
  WCA.legend(key, [{ label: top.label, color: secure }, { label: bottom.label, color: poor }]);
  function narrow(c) { return c.width < 600; }
  var NAME_GAP = 32;

  function place(drawn) {
    var a = drawn.getDatasetMeta(0).data, b = drawn.getDatasetMeta(1).data;
    var names = [["secure", a[0]], ["disadvantaged", b[0]]].map(function (pair) {
      return { el: frame.querySelector('.gap-name[data-series="' + pair[0] + '"]'), key: pair[0], point: pair[1] };
    });
    var fits = !narrow(drawn) && names.every(function (n) { return n.point.x - NAME_GAP - n.el.offsetWidth >= 0; });
    if (key.hidden !== fits) key.hidden = fits;
    names.forEach(function (n) {
      n.el.style.color = text[n.key];
      n.el.style.left = Math.max(n.point.x - NAME_GAP - n.el.offsetWidth, 0) + "px";
      n.el.style.top = (n.point.y - n.el.offsetHeight / 2) + "px";
      n.el.classList.toggle("placed", fits);
    });
    chart.measures.forEach(function (m, i) {
      var gapBox = frame.querySelector('.gap-box[data-index="' + i + '"]');
      putNote(gapBox, a[i].x - gapBox.offsetWidth / 2, (a[i].y + b[i].y) / 2 - gapBox.offsetHeight / 2);
    });
  }

  new Chart(canvas, {
    type: "line",
    data: { labels: labels, datasets: [top, bottom] },
    options: {
      interaction: { mode: "index", intersect: false },
      layout: { padding: function (c) { return { left: narrow(c.chart) ? 6 : 56, right: narrow(c.chart) ? 16 : 24, top: 10, bottom: 4 }; } },
      scales: {
        x: { offset: true, grid: { display: true, drawOnChartArea: false, drawTicks: true, tickLength: 8, color: WCA.colors.muted },
             border: { display: true, color: WCA.colors.muted },
             ticks: { color: WCA.colors.ink, maxRotation: 0, autoSkip: false,
                      font: function (c) { return { size: narrow(c.chart) ? 12 : 13, weight: "600" }; },
                      callback: function (value) {
                        var lines = labels[value];
                        return narrow(this.chart) ? [].concat.apply([], lines.map(function (line) { return wrap(line, 10); })) : lines;
                      } } },
        y: { display: false, min: low, max: high },
      },
      plugins: {
        filler: { drawTime: "beforeDatasetsDraw" },
        pointWords: { size: VALUE_SIZE, notes: chart.measures.map(function (m, i) {
          return { dataset: 0, index: i, lines: [WCA.fmt.pct(m.secure)], color: text.secure };
        }).concat(chart.measures.map(function (m, i) {
          return { dataset: 1, index: i, lines: [WCA.fmt.pct(m.disadvantaged)], color: text.disadvantaged, place: "below" };
        })) },
        tooltip: { callbacks: {
          title: function (items) { return labels[items[0].dataIndex].join(" "); },
          label: function (item) { return item.dataset.label + ": " + WCA.fmt.pct(item.parsed.y) + " proficient"; },
          afterBody: function (items) { return "Difference: " + chart.measures[items[0].dataIndex].gap_text + " points"; },
        } },
      },
    },
    plugins: [pointWords, { id: "placeWords", afterUpdate: function (drawn) { requestAnimationFrame(function () { place(drawn); }); } }],
  });
  describe(canvas, chart.title + ". " + chart.measures.map(function (m, i) {
    return labels[i].join(" ") + ": economically secure " + WCA.fmt.pct(m.secure) + ", economically disadvantaged " + WCA.fmt.pct(m.disadvantaged);
  }).join("; ") + ".");
}

function drawChronicAbsence(data) {
  var chart = data.charts.s3_17_chronic_absence;
  var card = document.getElementById("card-3-17");
  var status = document.getElementById("absence-status");
  var sets = { status: document.getElementById("bars-absence-status"), race: document.getElementById("bars-absence-race") };
  var shown = chart.years.length - 1;
  var highest = 0;
  chart.years.forEach(function (year) { year.status.concat(year.race).forEach(function (g) { highest = Math.max(highest, g.rate); }); });
  var max = ABSENCE_STEP * Math.ceil(highest / ABSENCE_STEP);
  function items(list, year) {
    return list.map(function (g) {
      return { key: g.key, label: g.label, value: g.rate, text: WCA.fmt.pct(g.rate),
               tip: "<strong>" + plainText(g.label) + ", " + year.school_year + "</strong><br>" + WCA.fmt.pct(g.rate) + " chronically absent" };
    });
  }
  var latest = chart.years[shown];
  var bars = {
    status: makeBars(sets.status, items(latest.status, latest), { max: max, step: ABSENCE_STEP, ref: latest.all }),
    race: makeBars(sets.race, items(latest.race, latest), { max: max, step: ABSENCE_STEP, ref: latest.all, axis: true }),
  };
  function show(y, moving) {
    var year = chart.years[y];
    shown = y;
    bars.status.update(items(year.status, year), { ref: year.all });
    bars.race.update(items(year.race, year), { ref: year.all });
    card.querySelectorAll(".js-year").forEach(function (el) { el.textContent = year.school_year.slice(0, 4) + "-" + (Number(year.school_year.slice(0, 4)) + 1); });
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === y ? "true" : "false"); });
    if (moving) status.textContent = "Showing school year " + year.school_year + ": all students " + WCA.fmt.pct(year.all) + " chronically absent.";
  }
  var buttons = yearButtons(document.getElementById("absence-years"), chart.years.map(function (y) { return y.school_year; }), function (y) { show(y, true); });
  show(shown, false);
}

function drawSuspensions(data) {
  var chart = data.charts.s3_18_suspensions;
  var card = document.getElementById("card-3-18");
  var status = document.getElementById("suspension-status");
  var years = chart.race.years, shown = years.length - 1;
  var everyRate = [];
  years.forEach(function (y) { y.groups.forEach(function (g) { everyRate.push(g.rate); }); });
  var max = roundStep(Math.max.apply(null, everyRate));
  function items(year) {
    return year.groups.map(function (g) {
      return { key: g.key, label: g.label, value: g.rate, text: WCA.fmt.pct(g.rate),
               tip: "<strong>" + plainText(g.label) + ", " + year.school_year + "</strong><br>" + WCA.fmt.pct(g.rate) + " suspended at least once (" +
                    WCA.fmt.count(g.suspended) + " of " + WCA.fmt.count(g.enrolled) + ")" };
    });
  }
  var race = makeBars(document.getElementById("bars-suspension-race"), items(years[shown]),
                      { max: max, step: SUSPENSION_RACE_STEP, axis: true, ref: years[shown].all });
  makeBars(document.getElementById("bars-suspension-districts"), chart.districts.rows.map(function (d) {
    return { key: d.code, label: d.label, value: d.rate, text: WCA.fmt.pct(d.rate), className: "district" + (d.gray ? " gray" : ""),
             tip: "<strong>" + plainText(d.label) + "</strong><br>" + WCA.fmt.pct(d.rate) + " of students suspended out of school, " + chart.districts.school_year };
  }), { max: SUSPENSION_DISTRICT_SCALE, step: SUSPENSION_DISTRICT_STEP, axis: true });
  function show(y, moving) {
    var year = years[y];
    shown = y;
    race.update(items(year), { ref: year.all });
    card.querySelectorAll(".js-year").forEach(function (el) { el.textContent = year.school_year; });
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === y ? "true" : "false"); });
    if (moving) status.textContent = "Showing school year " + year.school_year + ": countywide " + WCA.fmt.pct(year.all) + " suspended.";
  }
  var buttons = yearButtons(document.getElementById("suspension-years"), years.map(function (y) { return y.school_year; }), function (y) { show(y, true); });
  show(shown, false);
}

function drawYouthUnemployment(data) {
  var chart = data.charts.s4_3_youth_unemployment;
  var box = document.getElementById("tiles-unemployment");
  var who = { youth: "Westchester County, ages 20 to 24", state: "New York State, ages 20 to 24", older: "Westchester County, ages 25 and over" };
  Object.keys(who).forEach(function (key) {
    var part = chart[key];
    box.querySelector('.nt-tile[data-key="' + key + '"]').tip = "<strong>" + who[key] + ", " + chart.year + "</strong><br>" +
      WCA.fmt.pct(part.rate) + " unemployed<br>" + WCA.fmt.count(part.unemployed) + " of " + WCA.fmt.count(part.labor_force) + " people in the labor force";
  });
  hoverTips(box);
}

function drawUnemploymentByGender(data) {
  var chart = data.charts.s4_4_unemployment_by_gender;
  var canvas = document.getElementById("chart-jobless-gender");
  var key = document.getElementById("legend-jobless");
  var gray = WCA.db.race.all.steps;
  var colors = {
    men: [WCA.cssVar("--db-young-adults-light"), WCA.cssVar("--db-young-adults")],
    women: [WCA.cssVar("--db-women-light"), WCA.cssVar("--db-women")],
    all: gray,
  };
  var highest = Math.max.apply(null, chart.groups.map(function (g) { return Math.max.apply(null, g.rates); }));
  var top = Math.ceil(highest / JOBLESS_STEP) * JOBLESS_STEP;
  WCA.legend(key, chart.periods.map(function (period, p) { return { label: period, color: gray[p] }; }));

  function narrow(width) { return width < 520; }
  function groupShare(width) { return narrow(width) ? 0.9 : 0.72; }

  new Chart(canvas, {
    type: "bar",
    data: {
      labels: chart.groups.map(function (g) { return [g.label, chart.ages]; }),
      datasets: chart.periods.map(function (period, p) {
        return {
          label: period,
          data: chart.groups.map(function (g) { return g.rates[p]; }),
          backgroundColor: chart.groups.map(function (g) { return colors[g.key][p]; }),
        };
      }),
    },
    options: {
      datasets: { bar: { barPercentage: 0.96, categoryPercentage: groupShare(canvas.parentNode.clientWidth), maxBarThickness: 104 } },
      onResize: function (drawn, size) { drawn.options.datasets.bar.categoryPercentage = groupShare(size.width); },
      layout: { padding: { top: 20 } },
      scales: {
        x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0,
             font: function (context) { return { size: narrow(context.chart.width) ? 12 : 13 }; } } },
        y: { beginAtZero: true, max: top, ticks: { stepSize: JOBLESS_STEP, callback: pctTick } },
      },
      plugins: {
        columnValues: { place: "inside", size: 14, keep: 20, narrow: 520, narrowSize: 12,
                        text: function (d, i) { return WCA.fmt.pct(chart.groups[i].rates[d]); } },
        footWords: { keep: 26, lines: function (d) { return [chart.periods[d]]; },
                     onFit: function (fit) { if (key.hidden !== fit) key.hidden = fit; } },
        tooltip: { callbacks: {
          title: function (items) { return chart.groups[items[0].dataIndex].label + ", " + chart.ages.toLowerCase(); },
          label: function (item) {
            var group = chart.groups[item.dataIndex], p = item.datasetIndex;
            return [chart.periods[p] + ": " + WCA.fmt.pct(group.rates[p]) + " unemployed",
                    WCA.fmt.count(group.unemployed[p]) + " of " + WCA.fmt.count(group.labor_force[p]) + " people in the labor force"];
          },
        } },
      },
    },
    plugins: [columnValues, footWords],
  });

  describe(canvas, chart.title + ". " + chart.groups.map(function (g) {
    return g.label + ": " + chart.periods.map(function (period, p) { return WCA.fmt.pct(g.rates[p]) + " in " + period; }).join(", ");
  }).join("; ") + ".");
}

function drawMinimumWageAndRent(data) {
  var chart = data.charts.s4_5_minimum_wage_and_rent;
  var wage = chart.wage, rents = chart.rents, earnings = chart.earnings;
  var status = document.getElementById("earnings-status");

  var tiles = document.getElementById("tiles-rent");
  var hud = "U.S. Department of Housing and Urban Development, fiscal year " + plainText(rents.fiscal_year);
  tiles.querySelector('[data-key="studio"]').tip = "<strong>Fair market rent, studio apartment</strong><br>" + WCA.fmt.dollars(rents.studio) + " a month<br>" + hud;
  tiles.querySelector('[data-key="one_bedroom"]').tip = "<strong>Fair market rent, one-bedroom apartment</strong><br>" + WCA.fmt.dollars(rents.one_bedroom) + " a month<br>" + hud;
  tiles.querySelector('[data-key="affordable"]').tip = "<strong>What a full-time minimum-wage worker can afford</strong><br>" +
    WCA.fmt.dollars(wage.affordable_rent) + " a month: " + wage.affordable_share_pct + "% of " + WCA.fmt.dollars(wage.annual_pay) + " a year<br>" +
    plainText(wage.hourly_text) + " an hour, " + WCA.fmt.count(wage.hours) + " hours a year";
  hoverTips(tiles);

  var box = document.getElementById("chart-earnings");
  var highest = Math.max.apply(null, earnings.groups.map(function (g) { return g.monthly; }));
  var items = earnings.groups.map(function (g) {
    return { key: g.key, label: g.label, value: g.monthly, text: WCA.fmt.dollars(g.monthly), className: g.young ? "young-adults" : "other-ages",
             tip: "<strong>" + plainText(g.label) + ", " + earnings.year + "</strong><br>" + WCA.fmt.dollars(g.monthly) + " a month on average" +
                  (g.jobs === null ? "" : "<br>" + WCA.fmt.count(g.jobs) + " jobs held for a full quarter") };
  });
  var bars = makeSlotBars(box, items, { max: Math.ceil(highest / EARNINGS_STEP) * EARNINGS_STEP, step: EARNINGS_STEP,
                                         tick: WCA.fmt.dollars, ref: rents.studio, refText: WCA.fmt.dollars });
  var views = [earnings.groups.filter(function (g) { return g.bulletin; }), earnings.groups];
  function show(v, moving) {
    var groups = views[v];
    bars.show(groups.map(function (g) { return g.key; }));
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === v ? "true" : "false"); });
    describe(bars.list, "Average monthly earnings by age group in Westchester County, " + earnings.year + ". " + groups.map(function (g) {
      return g.label + ": " + WCA.fmt.dollars(g.monthly);
    }).join("; ") + ". Fair market rent for a studio apartment: " + WCA.fmt.dollars(rents.studio) + " a month.");
    if (moving) status.textContent = "Showing " + groups.length + " age groups.";
  }
  var buttons = yearButtons(document.getElementById("earnings-views"), EARNINGS_VIEW_NAMES, function (v) { show(v, true); });
  show(0, false);
}

function drawEducationalAttainment(data) {
  var chart = data.charts.s4_7_educational_attainment;
  var diploma = chart.diploma, degrees = chart.degrees;

  function point(angle, r) {
    var a = angle * Math.PI / 180;
    return (r * Math.sin(a)).toFixed(2) + " " + (-r * Math.cos(a)).toFixed(2);
  }
  function slice(a0, a1) {
    return "M0 0L" + point(a0, 100) + "A100 100 0 " + (a1 - a0 > 180 ? 1 : 0) + " 1 " + point(a1, 100) + "Z";
  }

  function drawPie(pie, parts, words) {
    var whole = parts.reduce(function (sum, part) { return sum + part.share; }, 0);
    var from = 180 - parts[0].share / whole * 180, html = "";
    parts.forEach(function (part) {
      var to = from + part.share / whole * 360, middle = (from + to) / 2 * Math.PI / 180;
      var fill = WCA.cssVar(part.color);
      html += '<path class="pie-slice" data-slice="' + part.key + '" fill="' + fill + '" d="' + slice(from, to) + '"/>';
      var label = pie.querySelector('.pie-label[data-slice="' + part.key + '"]');
      label.style.left = (50 + 50 * part.out * Math.sin(middle)) + "%";
      label.style.top = (50 - 50 * part.out * Math.cos(middle)) + "%";
      label.style.color = textOn(fill);
      from = to;
    });
    pie.insertAdjacentHTML("afterbegin", '<svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">' + html + "</svg>");
    parts.forEach(function (part) { pie.querySelector('.pie-slice[data-slice="' + part.key + '"]').tip = part.tip; });
    hoverTips(pie);
    describe(pie, words);
  }

  var young = "Westchester's " + diploma.ages.replace(" to ", "- to ") + "-year-olds, " + plainText(chart.period);
  var older = "Westchester's " + degrees.ages.replace(" to ", "- to ") + "-year-olds, " + plainText(chart.period);
  drawPie(document.getElementById("pie-diploma"), [
    { key: "without", share: diploma.without_whole, color: "--db-no-credential", out: 0.78,
      tip: "<strong>Do not have a high school diploma</strong><br>" + WCA.fmt.pct(diploma.without_whole, 0) + " of " + young + "<br>" +
           WCA.fmt.count(diploma.people - diploma.with) + " of " + WCA.fmt.count(diploma.people) + " young people" },
    { key: "with", share: diploma.with_whole, color: "--db-has-diploma", out: 0.44,
      tip: "<strong>Have a high school diploma or GED</strong><br>" + WCA.fmt.pct(diploma.with_whole, 0) + " of " + young + "<br>" +
           WCA.fmt.count(diploma.with) + " of " + WCA.fmt.count(diploma.people) + " young people" },
  ], "Westchester County youth ages " + diploma.ages + ", " + chart.period + ": of " + WCA.fmt.count(diploma.people) + " young people, " +
     WCA.fmt.pct(diploma.with_whole, 0) + " have a high school diploma or GED and " + WCA.fmt.pct(diploma.without_whole, 0) + " do not.");

  drawPie(document.getElementById("pie-degrees"), [
    { key: "associate", share: degrees.associate.share, color: "--db-associate", out: 0.8,
      tip: "<strong>Have an associate degree</strong><br>" + WCA.fmt.pct(degrees.associate.share) + " of " + older },
    { key: "bachelors", share: degrees.bachelors.share, color: "--db-bachelors", out: 0.5,
      tip: "<strong>Have a bachelor's degree or higher</strong><br>" + WCA.fmt.pct(degrees.bachelors.share) + " of " + older + "<br>" +
           WCA.fmt.count(degrees.bachelors.people) + " of " + WCA.fmt.count(degrees.people) + " young people<br>New York State: " + WCA.fmt.pct(degrees.state_bachelors) },
    { key: "none", share: degrees.none.share, color: "--db-no-credential", out: 0.52,
      tip: "<strong>Do not have a college degree</strong><br>" + WCA.fmt.pct(degrees.none.share) + " of " + older },
  ], "Westchester County youth ages " + degrees.ages + ", " + chart.period + ": of " + WCA.fmt.count(degrees.people) + " young people, " +
     WCA.fmt.pct(degrees.bachelors.share) + " have a bachelor's degree or higher, " + WCA.fmt.pct(degrees.none.share) + " do not have a college degree and " +
     WCA.fmt.pct(degrees.associate.share) + " have an associate degree.");
}

function drawCommunityCollege(data) {
  var chart = data.charts.s4_8_community_college;
  var canvas = document.getElementById("chart-college");
  var titleYear = document.getElementById("college-from"), status = document.getElementById("college-status");
  var color = WCA.cssVar("--db-college");
  var every = chart.every_year;
  var first = chart.years[0], last = chart.years[chart.years.length - 1];
  var EDGE = 0.4;
  var top = Math.max(COLLEGE_SCALE.max, Math.ceil(Math.max.apply(null, every.values) / COLLEGE_SCALE.step) * COLLEGE_SCALE.step);

  function inBulletin(year) { return chart.years.indexOf(year) >= 0; }
  function onBulletinLine(year) {
    for (var i = 1; i < chart.years.length; i++) {
      var a = chart.years[i - 1], b = chart.years[i];
      if (year > a && year < b) return chart.values[i - 1] + (chart.values[i] - chart.values[i - 1]) * (year - a) / (b - a);
    }
    return null;
  }
  var bulletinPoints = chart.years.map(function (year, i) { return { x: year, y: chart.values[i] }; });
  var everyPoints = every.years.map(function (year, i) { return { x: year, y: every.values[i] }; });
  var at = 0;

  function notesFor(points, years) {
    var notes = [];
    points.forEach(function (p, i) {
      if (years.indexOf(p.x) < 0) return;
      var next = points[i + 1];
      var note = { index: i, lines: [WCA.fmt.count(p.y)] };
      if (p.x === last) { note.side = "left"; note.size = 18; note.color = color; }
      else if (next && next.y > p.y) note.place = "below";
      notes.push(note);
    });
    return notes;
  }
  function fewerNotes(points, years) {
    var lowest = Math.min.apply(null, points.filter(function (p) { return years.indexOf(p.x) >= 0; }).map(function (p) { return p.y; }));
    return notesFor(points, years).filter(function (note) {
      var p = points[note.index];
      return p.x === years[0] || p.x === last || p.y === lowest;
    });
  }

  var series = lineSeries("Fall enrollment", bulletinPoints, color);
  series.borderWidth = 4;
  series.pointRadius = function (context) {
    var p = context.raw;
    return (!p || inBulletin(p.x) || p.x < first) ? 5 : 5 * at;
  };
  series.pointHoverRadius = function (context) { var p = context.raw; return (!p || inBulletin(p.x) || p.x < first) ? 6 : 6 * at; };

  var line = new Chart(canvas, {
    type: "line",
    data: { datasets: [series] },
    options: {
      interaction: { mode: "nearest", axis: "x", intersect: false },
      layout: { padding: { top: 6, right: 8 } },
      scales: {
        x: { type: "linear", min: first - EDGE, max: last + EDGE, grid: { display: false },
             afterBuildTicks: function (axis) {
               var years = at > 0 ? every.years : chart.years, room = (axis.maxWidth || axis.width || 600) / (axis.max - axis.min);
               var kept = [], after = Infinity;
               for (var i = years.length - 1; i >= 0; i--) {
                 if (years[i] < axis.min) break;
                 if ((after - years[i]) * room < 38) continue;
                 kept.unshift({ value: years[i] });
                 after = years[i];
               }
               axis.ticks = kept;
             },
             ticks: { maxRotation: 0, autoSkip: false, callback: function (value) { return String(value); } } },
        y: { min: 0, max: top, ticks: { stepSize: COLLEGE_SCALE.step, callback: function (value) { return WCA.fmt.count(value); } } },
      },
      plugins: {
        pointWords: { size: 13, notes: notesFor(bulletinPoints, chart.years), narrow: 520, narrowNotes: fewerNotes(bulletinPoints, chart.years) },
        tooltip: { callbacks: {
          title: function (items) { return "Fall " + items[0].parsed.x; },
          label: function (item) { return WCA.fmt.count(item.parsed.y) + " students"; },
        } },
      },
    },
    plugins: [pointWords, hoverLine],
  });

  function place(t) {
    at = t = t < 0.001 ? 0 : (t > 0.999 ? 1 : t);
    var words = line.options.plugins.pointWords;
    if (t === 0) {
      series.data = bulletinPoints;
      words.notes = notesFor(bulletinPoints, chart.years);
      words.narrowNotes = fewerNotes(bulletinPoints, chart.years);
    } else {
      var points = everyPoints.map(function (p) {
        var onLine = inBulletin(p.x) ? null : onBulletinLine(p.x);
        return onLine === null ? p : { x: p.x, y: onLine + (p.y - onLine) * t };
      });
      var labelled = t === 1 ? [every.years[0]].concat(chart.years) : chart.years;
      series.data = points;
      words.notes = notesFor(points, labelled);
      words.narrowNotes = fewerNotes(points, labelled);
      [words.notes, words.narrowNotes].forEach(function (notes) {
        notes.forEach(function (note) { if (points[note.index].x === every.years[0] && !inBulletin(every.years[0])) note.place = "below"; });
      });
    }
    line.options.scales.x.min = first - EDGE + (every.years[0] - first) * t;
    line.update("none");
  }

  var stop = null;
  function show(v) {
    if (stop) stop();
    stop = glide(at, v, 650, place);
    titleYear.textContent = v ? every.years[0] : first;
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === v ? "true" : "false"); });
    status.textContent = "Showing fall " + (v ? every.years[0] : first) + " to fall " + last + (v ? ", every year." : ", the Bulletin's years.");
    describe(canvas, "Fall enrollment at Westchester Community College. " + (v ? everyPoints : bulletinPoints).map(function (p) {
      return p.x + ": " + WCA.fmt.count(p.y);
    }).join(", ") + ".");
  }
  var buttons = yearButtons(document.getElementById("college-views"), [COLLEGE_VIEW_WORD + " " + first, COLLEGE_VIEW_WORD + " " + every.years[0]], show);
  buttons[0].setAttribute("aria-pressed", "true");
  describe(canvas, chart.title + ". " + bulletinPoints.map(function (p) { return p.x + ": " + WCA.fmt.count(p.y); }).join(", ") + ".");
}

function drawYoungAdultsAndJustice(data) {
  var chart = data.charts.s4_9_young_adults_and_justice;
  var adults = chart.adults, arrests = chart.arrests, young = chart.young_people, custody = chart.custody;
  var steps = JUSTICE_SCALES;

  makeBars(document.getElementById("chart-adult-shares"), [
    { key: "adults", className: "adults", label: JUSTICE_BAR_NAMES.adults, value: adults.share, text: WCA.fmt.pct(adults.share),
      tip: "<strong>Ages 18 to 24 among all adults, " + adults.year + "</strong><br>" + WCA.fmt.pct(adults.share) + ": " +
           WCA.fmt.count(adults.young) + " of " + WCA.fmt.count(adults.adults) + " residents 18 and over" },
    { key: "arrests", className: "arrests", label: JUSTICE_BAR_NAMES.arrests, value: arrests.share, text: WCA.fmt.pct(arrests.share),
      tip: "<strong>Ages 18 to 24 among adult arrests, " + arrests.year + "</strong><br>" + WCA.fmt.pct(arrests.share) + ": " +
           WCA.fmt.count(arrests.young) + " of " + WCA.fmt.count(arrests.adults) + " arrests of people 18 and older" },
  ], { max: Math.ceil(Math.max(adults.share, arrests.share) / steps.adults.step) * steps.adults.step, step: steps.adults.step, axis: true });

  makeBars(document.getElementById("chart-custody-shares"), [
    { key: "young-people", className: "young-people", label: JUSTICE_BAR_NAMES.young_people, value: young.share, text: WCA.fmt.pct(young.share_whole, 0),
      tip: "<strong>Black or Hispanic, among all 18- to 24-year-olds, " + plainText(young.period) + "</strong><br>" + WCA.fmt.pct(young.share) + ": " +
           WCA.fmt.count(young.black_or_hispanic) + " of " + WCA.fmt.count(young.people) + " young people" },
    { key: "custody", className: "custody", label: JUSTICE_BAR_NAMES.custody, value: custody.share_whole, text: WCA.fmt.pct(custody.share_whole, 0),
      tip: "<strong>Black or Hispanic, among 18- to 24-year-olds in state custody, " + custody.year + "</strong><br>" + WCA.fmt.pct(custody.share_whole, 0) + ": " +
           WCA.fmt.count(custody.black_or_hispanic) + " of " + WCA.fmt.count(custody.people) + " people from Westchester cases" },
  ], { max: steps.custody.max, step: steps.custody.step, axis: true });

  document.querySelectorAll("#chart-adult-shares .hb-label, #chart-custody-shares .hb-label").forEach(function (name) {
    name.innerHTML = plainText(name.textContent).replace(/\d+-(?: to )?\d+(?:-year-olds)?/g, function (range) {
      return '<span class="keep-together">' + range + "</span>";
    });
  });
}

function drawDisconnectedYouth(data) {
  var chart = data.charts.s4_10_disconnected_youth;
  var canvas = document.getElementById("chart-disconnected");
  var key = document.getElementById("legend-disconnected");
  var status = document.getElementById("disconnected-status"), titleWords = document.getElementById("disconnected-by");
  var race = WCA.db.race, last = chart.periods.length - 1;
  var youngSteps = [WCA.cssVar("--db-young-adults-light"), WCA.cssVar("--db-young-adults")];
  var views = [
    { groups: chart.groups, steps: function (g) { return race[g.key].steps; } },
    { groups: chart.ages, steps: function (g) { return g.key === "all" ? race.all.steps : youngSteps; } },
  ];
  var shown = 0;
  var everyRate = [];
  views.forEach(function (view) { view.groups.forEach(function (g) { everyRate = everyRate.concat(g.rates); }); });
  var top = Math.ceil(Math.max.apply(null, everyRate) / DISCONNECTED_STEP) * DISCONNECTED_STEP;
  var most = Math.max.apply(null, views.map(function (view) { return view.groups.length; }));
  WCA.legend(key, chart.periods.map(function (period, p) { return { label: period, color: race.all.steps[p] }; }));

  function periodLines(p) { var years = chart.periods[p].split("-"); return [years[0], "to", years[1]]; }
  function groupShare(view) { return 0.74 * view.groups.length / most; }
  function datasets(view, flat, into) {
    return chart.periods.map(function (period, p) {
      var set = into ? into[p] : { label: period };
      set.data = view.groups.map(function (g, i) { return flat && i > 0 ? 0 : g.rates[p]; });
      set.backgroundColor = view.groups.map(function (g) { return view.steps(g)[p]; });
      return set;
    });
  }
  function rate(d, i) { var g = views[shown].groups[i]; return g ? WCA.fmt.pct(g.rates[d]) : null; }

  var bars = new Chart(canvas, {
    type: "bar",
    data: { labels: views[0].groups.map(function (g) { return g.label; }), datasets: datasets(views[0], false) },
    options: {
      datasets: { bar: { barPercentage: 0.94, categoryPercentage: groupShare(views[0]), maxBarThickness: 50 } },
      layout: { padding: { top: 20 } },
      scales: {
        x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0,
             font: function (context) { return { size: context.chart.width < 520 ? 11 : 13 }; },
             callback: function (value) {
               var slim = this.chart.width < 520;
               function linesOf(label) { return (slim && DISCONNECTED_NARROW_NAMES[label]) || wrap(label, slim ? 9 : 16); }
               var lines = linesOf(this.getLabelForValue(value)).slice(), most = 1;
               views.forEach(function (view) { view.groups.forEach(function (g) { most = Math.max(most, linesOf(g.label).length); }); });
               while (lines.length < most) lines.push("");
               return lines;
             } } },
        y: { beginAtZero: true, max: top, ticks: { stepSize: DISCONNECTED_STEP, callback: pctTick } },
      },
      plugins: {
        columnValues: { place: "above", weight: "600", text: rate, size: function (width) { return width < 720 ? 12 : 13; },
                        narrow: 640, narrowSize: 12, narrowText: function (d, i) { return d === last ? rate(d, i) : null; } },
        footWords: { lines: function (d, i) { return i === 0 ? periodLines(d) : null; },
                     onFit: function (fit) { if (key.hidden !== fit) key.hidden = fit; } },
        tooltip: { callbacks: {
          title: function (items) { var g = views[shown].groups[items[0].dataIndex]; return g ? g.label + ", ages 16 to 24" : ""; },
          label: function (item) {
            var g = views[shown].groups[item.dataIndex], p = item.datasetIndex;
            if (!g) return "";
            var lines = [chart.periods[p] + ": " + WCA.fmt.pct(g.rates[p]) + (g.margins ? " (± " + g.margins[p].toFixed(1) + " points)" : "")];
            if (g.people) lines.push(WCA.fmt.count(g.people[p]) + " of " + WCA.fmt.count(g.of[p]) + " young people");
            if (g.small_sample && g.small_sample[p]) lines.push("Small sample: read with care");
            return lines;
          },
        } },
      },
    },
    plugins: [columnValues, footWords],
  });

  function describeView(v) {
    describe(canvas, chart.title.replace("by race and ethnicity", DISCONNECTED_VIEWS[v].title) + ". " + views[v].groups.map(function (g) {
      return g.label + ": " + chart.periods.map(function (period, p) { return WCA.fmt.pct(g.rates[p]) + " in " + period; }).join(", ");
    }).join("; ") + ".");
  }

  var waiting = [];
  function step(ms, easing, change) {
    change();
    moveChart(bars, ms, easing);
  }
  function show(v) {
    if (v === shown && !waiting.length) return;
    waiting.forEach(clearTimeout);
    waiting = [];
    var from = views[shown], to = views[v];
    buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", i === v ? "true" : "false"); });
    titleWords.textContent = DISCONNECTED_VIEWS[v].title;
    status.textContent = "Showing the rates " + DISCONNECTED_VIEWS[v].title + ".";
    function arrive() {
      shown = v;
      bars.data.labels = to.groups.map(function (g) { return g.label; });
      bars.options.datasets.bar.categoryPercentage = groupShare(to);
    }
    if (STILL) {
      step(0, null, function () { arrive(); datasets(to, false, bars.data.datasets); });
    } else {
      step(260, "easeInQuad", function () { datasets(from, true, bars.data.datasets); });
      waiting.push(setTimeout(function () {
        step(320, "easeInOutQuad", function () { arrive(); datasets(to, true, bars.data.datasets); });
      }, 270));
      waiting.push(setTimeout(function () {
        waiting = [];
        step(380, "easeOutQuad", function () { datasets(to, false, bars.data.datasets); });
      }, 600));
    }
    describeView(v);
  }
  var buttons = yearButtons(document.getElementById("disconnected-views"), DISCONNECTED_VIEWS.map(function (view) { return view.name; }), show);
  buttons[0].setAttribute("aria-pressed", "true");
  describeView(0);
}

var SURFACE = WCA.cssVar("--white");

var STILL = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

var GRID = WCA.cssVar("--db-grid");

function useChartLines() {
  Chart.defaults.scale.grid.color = GRID;
}

function describe(element, text) {
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", text);
}

function lineSeries(label, values, color) {
  return {
    label: label, data: values, spanGaps: true,
    borderColor: color, backgroundColor: color, borderWidth: 3,
    pointBackgroundColor: color, pointBorderColor: SURFACE, pointBorderWidth: 2, pointRadius: 5, pointHoverRadius: 6,
  };
}

function dotsAcrossGaps(series, pale) {
  function crossesGap(part) { return part.p0.skip || part.p1.skip; }
  series.segment = {
    borderColor: function (part) { return crossesGap(part) ? pale : undefined; },
    borderDash: function (part) { return crossesGap(part) ? [0.1, 8] : undefined; },
    borderCapStyle: function (part) { return crossesGap(part) ? "round" : undefined; },
  };
  return series;
}

function placeLineNames(drawn, frame, series, colors, gap) {
  var area = drawn.chartArea;
  series.forEach(function (s, d) {
    var name = frame.querySelector('.line-name[data-series="' + s.key + '"]');
    if (!name) return;
    var points = drawn.getDatasetMeta(d).data.filter(function (point) { return !point.skip; });
    name.style.color = colors[s.key];
    name.style.maxWidth = Math.max(120, area.right - area.left - 16) + "px";
    var left = area.left + 8, right = left + name.offsetWidth, highest = Infinity;
    points.forEach(function (point, i) {
      if (point.x >= left - 1 && point.x <= right) highest = Math.min(highest, point.y);
      if (i > 0 && points[i - 1].x < right && point.x > right) {
        var before = points[i - 1];
        highest = Math.min(highest, before.y + (point.y - before.y) * (right - before.x) / (point.x - before.x));
      }
    });
    if (highest === Infinity && points.length) highest = points[0].y;
    name.style.left = left + "px";
    name.style.top = Math.max(highest - name.offsetHeight - (gap === undefined ? 9 : gap), 0) + "px";
    name.classList.add("placed");
  });
}

function spread(items, gap, top, bottom) {
  items.sort(function (a, b) { return a.y - b.y; });
  for (var pass = 0; pass < 12; pass++) {
    for (var i = 1; i < items.length; i++) {
      var short = gap - (items[i].y - items[i - 1].y);
      if (short > 0) { items[i - 1].y -= short / 2; items[i].y += short / 2; }
    }
  }
  items.forEach(function (item, i) { item.y = Math.max(item.y, top + i * gap); });
  for (var k = items.length - 1; k >= 0; k--) items[k].y = Math.min(items[k].y, bottom - (items.length - 1 - k) * gap);
}

function glide(from, to, ms, draw) {
  if (STILL || from === to) { draw(to); return function () {}; }
  var started = null, stopped = false;
  function step(now) {
    if (stopped) return;
    if (started === null) started = now;
    var t = Math.min((now - started) / ms, 1);
    var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    draw(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  return function () { stopped = true; };
}

function hatch(color, stripe) {
  var sharp = window.devicePixelRatio || 1;
  var size = 8 * sharp;
  var tile = document.createElement("canvas");
  tile.width = tile.height = size;
  var pen = tile.getContext("2d");
  pen.fillStyle = color;
  pen.fillRect(0, 0, size, size);
  pen.strokeStyle = stripe;
  pen.lineWidth = 2 * sharp;
  pen.beginPath();
  pen.moveTo(0, size); pen.lineTo(size, 0);
  pen.moveTo(-size / 2, size / 2); pen.lineTo(size / 2, -size / 2);
  pen.moveTo(size / 2, size * 1.5); pen.lineTo(size * 1.5, size / 2);
  pen.stroke();
  var pattern = pen.createPattern(tile, "repeat");
  if (pattern.setTransform && window.DOMMatrix) pattern.setTransform(new DOMMatrix().scale(1 / sharp));
  return pattern;
}

function textOn(color) {
  var c = color.replace("#", "");
  var parts = [0, 2, 4].map(function (i) {
    var v = parseInt(c.substr(i, 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  var light = 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
  return (1.05 / (light + 0.05)) >= 4.5 ? SURFACE : WCA.colors.ink;
}

function pctTick(value) { return value + "%"; }
function compactCount(value) { return value >= 1000 ? (value / 1000) + "K" : String(value); }
function compactDollars(value) { return "$" + compactCount(value); }

function yearTicks(step) {
  return function (value, index, ticks) {
    var every = step, room = this.maxWidth || 0;
    while (room > 0 && every < ticks.length && room / (ticks.length / every) < 36) every += step;
    return (ticks.length - 1 - index) % every === 0 ? this.getLabelForValue(value) : null;
  };
}

function niceCeiling(x) {
  var power = Math.pow(10, Math.floor(Math.log10(x)));
  var steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  for (var i = 0; i < steps.length; i++) if (steps[i] * power >= x) return steps[i] * power;
  return 10 * power;
}

function monthName(month) {
  var parts = month.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
}

function whenLayoutChanges(fn, element) {
  var waiting = false;
  window.addEventListener("resize", function () {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(function () { waiting = false; fn(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn);
  if (element && window.ResizeObserver) new ResizeObserver(function () { fn(); }).observe(element);
}

function useHoverBox() {
  Chart.defaults.plugins.tooltip.enabled = false;
  Chart.defaults.plugins.tooltip.external = function (context) {
    var tip = context.tooltip;
    if (!tip || tip.opacity === 0) { WCA.tooltip.hide(); return; }
    var lines = [];
    (tip.title || []).forEach(function (line) { lines.push("<strong>" + plainText(line) + "</strong>"); });
    (tip.body || []).forEach(function (part) { part.lines.forEach(function (line) { lines.push(plainText(line)); }); });
    var canvas = context.chart.canvas.getBoundingClientRect();
    WCA.tooltip.show(lines.join("<br>"), canvas.left + tip.caretX, canvas.top + tip.caretY);
  };
}

function plainText(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function textWidth(text, weightAndSize) {
  var pen = textWidth.pen || (textWidth.pen = document.createElement("canvas").getContext("2d"));
  pen.font = weightAndSize + " " + WCA.font;
  return pen.measureText(text).width;
}

function refill(box, prefix, numbers) {
  box.querySelectorAll('[data-fill^="' + prefix + '"]').forEach(function (el) {
    var value = WCA.get(numbers, el.getAttribute("data-fill").slice(prefix.length));
    if (value === undefined || value === null) return;
    var format = el.getAttribute("data-format") || "count";
    el.textContent = format === "raw" ? value : format === "pct" ? WCA.fmt.pct(value) : format === "pct0" ? WCA.fmt.pct(value, 0)
                   : format === "dollars" ? WCA.fmt.dollars(value) : WCA.fmt.count(value);
  });
}

function labelCells(table) {
  if (!table) return;
  table.querySelectorAll("tbody").forEach(function (block) {
    var heads = block.querySelector("tr.heads") || table.querySelector("thead tr");
    if (!heads) return;
    var names = Array.prototype.map.call(heads.children, function (cell) {
      return (cell.querySelector(".col-name") || cell).textContent.replace(/\s+/g, " ").trim();
    });
    block.querySelectorAll("tr:not(.heads)").forEach(function (row) {
      Array.prototype.forEach.call(row.children, function (cell, i) {
        if (cell.tagName === "TD") cell.setAttribute("data-label", names[i] || "");
      });
    });
  });
}

function hoverTips(box) {
  box.addEventListener("mousemove", function (event) {
    var el = event.target;
    while (el && el !== box && !el.tip) el = el.parentNode;
    if (el && el.tip) WCA.tooltip.show(el.tip, event.clientX, event.clientY);
    else WCA.tooltip.hide();
  });
  box.addEventListener("mouseleave", WCA.tooltip.hide);
}

var barNotes = {
  id: "barNotes",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.text) return;
    var write = (o.narrow && o.narrowText && chart.width < o.narrow) ? o.narrowText : o.text;
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = "600 " + ((o.narrow && o.narrowSize && chart.width < o.narrow) ? o.narrowSize : (o.size || 13)) + "px " + WCA.font;
    ctx.fillStyle = WCA.colors.ink;
    ctx.strokeStyle = SURFACE; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    chart.data.datasets.forEach(function (dataset, d) {
      if (!chart.isDatasetVisible(d)) return;
      chart.getDatasetMeta(d).data.forEach(function (bar, i) {
        var text = write(d, i);
        if (text === null || text === undefined) return;
        var at = bar.getProps(["x", "y"], true);
        ctx.strokeText(text, at.x, at.y - 4);
        ctx.fillText(text, at.x, at.y - 4);
      });
    });
    ctx.restore();
  },
};

var pointWords = {
  id: "pointWords",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.notes) return;
    var ctx = chart.ctx, area = chart.chartArea;
    var notes = (o.narrow && o.narrowNotes && chart.width < o.narrow) ? o.narrowNotes : o.notes;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    notes.forEach(function (note) {
      var d = note.dataset || 0;
      var point = chart.getDatasetMeta(d).data[note.index];
      if (!point || point.skip || !chart.isDatasetVisible(d)) return;
      var size = note.size || o.size || 13, lineHeight = Math.round(size * 1.25);
      ctx.font = (note.weight || o.weight || "700") + " " + size + "px " + WCA.font;
      var width = Math.max.apply(null, note.lines.map(function (line) { return ctx.measureText(line).width; }));
      var height = note.lines.length * lineHeight;
      var middle = (note.side === "left" ? point.x + 6 - width / 2 : (note.side === "right" ? point.x - 6 + width / 2 : point.x)) + (note.dx || 0);
      var from = o.reach === "canvas" ? 0 : area.left, to = o.reach === "canvas" ? chart.width : area.right;
      var x = Math.min(Math.max(middle, from + width / 2 + 2), to - width / 2 - 2);
      var top = note.place === "below" ? point.y + 12 : point.y - 12 - height;
      ctx.fillStyle = note.patch || SURFACE;
      ctx.fillRect(x - width / 2 - 3, top - 1, width + 6, height + 2);
      ctx.fillStyle = note.color || WCA.colors.ink;
      note.lines.forEach(function (line, k) { ctx.fillText(line, x, top + lineHeight * (k + 0.5)); });
    });
    ctx.restore();
  },
};

var valuesInBars = {
  id: "valuesInBars",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.format) return;
    var ctx = chart.ctx, size = o.size || 13, names = [];
    ctx.save();
    ctx.textBaseline = "middle";
    chart.data.datasets.forEach(function (dataset, d) {
      if (!chart.isDatasetVisible(d)) return;
      var bars = chart.getDatasetMeta(d).data;
      bars.forEach(function (bar, i) {
        var value = dataset.data[i];
        if (value === null || value === undefined) return;
        var at = bar.getProps(["x", "y", "base"], true);
        var length = at.x - at.base, text = o.format(value);
        var fill = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[i] : dataset.backgroundColor;
        ctx.font = "600 " + size + "px " + WCA.font;
        var width = ctx.measureText(text).width;
        var inside = length >= width + 12;
        ctx.fillStyle = inside ? textOn(fill) : WCA.colors.ink;
        ctx.textAlign = inside ? "right" : "left";
        ctx.fillText(text, inside ? at.x - 7 : at.x + 5, at.y + 1);
        if (o.names && i === bars.length - 1) names.push({ text: dataset.label, x: at.base + 9, y: at.y + 1, color: textOn(fill), room: inside ? length - width - 30 : 0 });
      });
    });
    if (o.names) {
      ctx.font = "700 " + size + "px " + WCA.font;
      ctx.textAlign = "left";
      var fit = names.length > 0 && names.every(function (name) { return ctx.measureText(name.text).width <= name.room; });
      if (fit) names.forEach(function (name) { ctx.fillStyle = name.color; ctx.fillText(name.text, name.x, name.y); });
      if (o.onNames) o.onNames(fit);
    }
    ctx.restore();
  },
};

var lineNames = {
  id: "lineNames",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.names) return;
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = "700 " + (o.size || 14) + "px " + WCA.font;
    ctx.textAlign = "right"; ctx.textBaseline = "bottom";
    ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeStyle = SURFACE;
    chart.data.datasets.forEach(function (dataset, d) {
      var points = chart.getDatasetMeta(d).data, name = o.names[d];
      if (!name || !points.length || !chart.isDatasetVisible(d)) return;
      var end = points[points.length - 1], width = ctx.measureText(name).width, top = end.y;
      points.forEach(function (point) { if (point.x >= end.x - width && !isNaN(point.y)) top = Math.min(top, point.y); });
      ctx.strokeText(name, end.x, top - 9);
      ctx.fillStyle = dataset.borderColor;
      ctx.fillText(name, end.x, top - 9);
    });
    ctx.restore();
  },
};

var ringPointers = {
  id: "ringPointers",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.parts || !o.parts.length) return;
    var arcs = chart.getDatasetMeta(0).data, ctx = chart.ctx;
    if (!arcs.length) return;
    var ring = arcs[0].getProps(["x", "y", "outerRadius", "innerRadius"], true);
    var middle = (ring.outerRadius + ring.innerRadius) / 2;
    var top = ring.y + ring.outerRadius + 16;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    o.parts.forEach(function (part) {
      var arc = arcs[part.index] && arcs[part.index].getProps(["startAngle", "endAngle"], true);
      if (!arc || arc.endAngle - arc.startAngle < 0.03) return;
      var side = part.side === "left" ? -1 : 1;
      var x = ring.x + side * ring.outerRadius * 0.5;

      var wanted = Math.acos(side * ring.outerRadius * 0.5 / middle);
      var inset = Math.min(0.14, (arc.endAngle - arc.startAngle) / 4);
      var from = arc.startAngle + inset, to = arc.endAngle - inset, angle = null;
      [-1, 0, 1, 2].forEach(function (turn) {
        var candidate = wanted + turn * 2 * Math.PI;
        if (angle === null && candidate >= from && candidate <= to) angle = candidate;
      });
      if (angle === null) {
        function apart(a) { var d = Math.abs(a - wanted) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); }
        angle = apart(from) < apart(to) ? from : to;
      }
      var px = ring.x + middle * Math.cos(angle), py = ring.y + middle * Math.sin(angle);

      ctx.strokeStyle = WCA.colors.ink; ctx.fillStyle = WCA.colors.ink; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, top - 3); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 2 * Math.PI); ctx.fill();
      part.lines.forEach(function (line, k) {
        ctx.font = (k === 0 ? "400" : "600") + " 13px " + WCA.font;
        ctx.fillStyle = k === 0 ? WCA.colors.fine : WCA.colors.ink;
        ctx.fillText(line, x, top + k * 16);
      });
    });
    ctx.restore();
  },
};

var seriesNamesInBars = {
  id: "seriesNamesInBars",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.on) return;
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = "600 12px " + WCA.font;
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    chart.data.datasets.forEach(function (dataset, d) {
      var width = ctx.measureText(dataset.label).width;
      chart.getDatasetMeta(d).data.forEach(function (bar, i) {
        var at = bar.getProps(["x", "y", "base", "width"], true);
        if (at.width < width + 6 || at.base - at.y < 22) return;
        var fill = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[i] : dataset.backgroundColor;
        ctx.fillStyle = textOn(fill);
        ctx.fillText(dataset.label, at.x, at.base - 4);
      });
    });
    ctx.restore();
  },
};

var hoverLine = {
  id: "hoverLine",
  afterDatasetsDraw: function (chart) {
    var active = chart.tooltip && chart.tooltip.getActiveElements ? chart.tooltip.getActiveElements() : [];
    if (!active.length) return;
    var x = active[0].element.x, area = chart.chartArea, ctx = chart.ctx;
    ctx.save();
    ctx.strokeStyle = WCA.colors.muted;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, area.top); ctx.lineTo(x, area.bottom); ctx.stroke();
    ctx.restore();
  },
};

function horizontalBarOptions(plugins) {
  return {
    indexAxis: "y",
    datasets: { bar: { barPercentage: 0.7, categoryPercentage: 0.75 } },
    layout: { padding: { right: 48 } },
    scales: {
      x: { beginAtZero: true, grace: "10%", ticks: { callback: function (v) { return v + "%"; }, maxTicksLimit: 6 } },
      y: { grid: { display: false } },
    },
    plugins: plugins,
  };
}

function wrap(text, width) {
  var words = text.split(" "), lines = [], line = "";
  words.forEach(function (word) {
    if ((line + " " + word).trim().length > width && line) { lines.push(line); line = word; }
    else line = (line + " " + word).trim();
  });
  if (line) lines.push(line);
  return lines;
}

function roundStep(x) {
  var candidates = [1, 2, 2.5, 5, 10, 15, 20, 25, 30, 40, 50, 100];
  for (var i = 0; i < candidates.length; i++) if (candidates[i] >= x) return candidates[i];
  return Math.ceil(x / 100) * 100;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function coversLine(left, top, width, height, line) {
  for (var i = 0; i < line.length; i++) {
    var a = line[i], b = line[i + 1] || a;
    var steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
    for (var s = 0; s <= steps; s++) {
      var x = a.x + (b.x - a.x) * s / steps, y = a.y + (b.y - a.y) * s / steps;
      if (x >= left && x <= left + width && y >= top && y <= top + height) return true;
    }
  }
  return false;
}

function putNote(el, left, top) {
  el.style.left = left + "px";
  el.style.top = top + "px";
  el.classList.add("placed");
}

function pointAt(box, x, canvas, stay) {
  var row = box.parentNode;
  var target = canvas.getBoundingClientRect().left + x;
  if (!stay) {
    box.style.marginLeft = "0px";
    var rowLeft = row.getBoundingClientRect().left;
    var left = Math.min(Math.max(target - rowLeft - box.offsetWidth / 2, 0), Math.max(row.clientWidth - box.offsetWidth, 0));
    box.style.marginLeft = left + "px";
  }
  var at = target - box.getBoundingClientRect().left;
  box.style.setProperty("--at", Math.min(Math.max(at, 16), box.offsetWidth - 16) + "px");
}

function yearButtons(box, labels, onPress) {
  return labels.map(function (label, i) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", function () { onPress(i); });
    box.appendChild(button);
    return button;
  });
}

function makeBars(box, items, opts) {
  var state = { rows: {}, max: opts.max };
  var words = box.getAttribute("data-ref-words") || "{value}";
  var tick = opts.tick || function (v) { return v + "%"; };
  function part(tag, className) { var el = document.createElement(tag); el.className = className; return el; }
  var list = box.appendChild(part("div", "hb-rows"));
  var grid = opts.step ? list.appendChild(part("div", "hb-grid")) : null;
  var ref = opts.ref !== undefined ? list.appendChild(part("div", "hb-ref")) : null;
  if (ref) ref.innerHTML = "<i></i><b></b>";
  var axis = opts.axis ? box.appendChild(part("div", "hb-axis")) : null;
  state.list = list;
  var shown = [], refValue = null;

  box.style.setProperty("--max", state.max);
  if (grid) {
    var lines = "", numbers = "";
    for (var v = 0; v <= state.max + 1e-9; v += opts.step) {
      var at = (v / state.max * 100) + "%";
      lines += '<span style="left:' + at + '"></span>';
      numbers += '<span style="left:' + at + '">' + tick(v) + "</span>";
    }
    grid.innerHTML = lines;
    if (axis) axis.innerHTML = numbers;
  }

  function makeRow(item) {
    var row = part("div", "hb-row" + (item.className ? " " + item.className : ""));
    row.setAttribute("data-key", item.key);
    row.innerHTML = '<span class="hb-label"></span><span class="hb-track"><span class="hb-bar"><span class="hb-value"></span></span></span>';
    row.querySelector(".hb-label").textContent = item.label;
    state.rows[item.key] = row;
    return row;
  }

  function fit() {
    var anyTrack = list.querySelector(".hb-track");
    var width = anyTrack ? anyTrack.clientWidth : 0;
    if (!width) return;
    var refAt = refValue === null ? null : refValue / state.max * width;
    shown.forEach(function (item) {
      var row = state.rows[item.key], value = row.querySelector(".hb-value");
      var look = getComputedStyle(value), size = look.fontSize;
      var text = textWidth(item.text, "700 " + size) + 2;
      var bar = Math.max(item.value, 0) / state.max * width;
      var out = bar < text + 14;
      row.classList.toggle("out", out);
      value.style.color = out ? "" : textOn(getComputedStyle(row).getPropertyValue("--hue").trim());
      var shift = 4;
      if (out && refAt !== null && refAt > bar + shift - 5 && refAt < bar + shift + text + 8 + 5) shift = refAt - bar + 6;
      value.style.setProperty("--shift", shift + "px");
    });
    if (ref && refValue !== null) {
      var label = ref.querySelector("b"), half = label.offsetWidth / 2;
      label.style.left = Math.min(Math.max(refAt, half), Math.max(width - half, half)) + "px";
    }
  }
  function setRef(value) {
    if (!ref) return;
    refValue = value;
    ref.querySelector("i").style.left = (value / state.max * 100) + "%";
    ref.querySelector("b").textContent = words.replace("{value}", WCA.fmt.pct(value));
  }

  state.update = function (next, o) {
    o = o || {};
    if (o.ref !== undefined) setRef(o.ref);
    var before = {};
    Object.keys(state.rows).forEach(function (key) { before[key] = state.rows[key].getBoundingClientRect().top; });
    next.forEach(function (item) {
      var row = state.rows[item.key] || makeRow(item);
      row.classList.toggle("focus", !!item.focus);
      row.style.setProperty("--v", Math.max(item.value, 0));
      row.querySelector(".hb-value").textContent = item.text;
      row.querySelector(".hb-track").tip = item.tip || null;
      list.appendChild(row);
    });
    shown = next;
    fit();
    if (STILL) return;
    next.forEach(function (item) {
      var row = state.rows[item.key], moved = before[item.key] === undefined ? 0 : before[item.key] - row.getBoundingClientRect().top;
      if (!moved) return;
      row.style.transition = "none";
      row.style.transform = "translateY(" + moved + "px)";
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { row.style.transition = "transform 0.55s ease"; row.style.transform = ""; });
      });
    });
  };
  state.update(items, { ref: opts.ref });
  whenLayoutChanges(fit, box);
  if (box.classList.contains("fills")) box.style.flexGrow = items.length;
  hoverTips(box);
  return state;
}

var geographyLoad = null;
function loadGeography() {
  if (!geographyLoad) {
    geographyLoad = fetch(GEOGRAPHY_FILE).then(function (r) {
      if (!r.ok) throw new Error(GEOGRAPHY_FILE + " not found");
      return r.json();
    });
  }
  return geographyLoad;
}

function drawCountyMap(box, outlines, named) {
  var W = 400, latMiddle = 41.13, squeeze = Math.cos(latMiddle * Math.PI / 180);
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  function rings(geometry) { return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates; }
  outlines.features.forEach(function (f) {
    rings(f.geometry).forEach(function (polygon) {
      polygon.forEach(function (ring) {
        ring.forEach(function (c) {
          var x = c[0] * squeeze, y = -c[1];
          if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
        });
      });
    });
  });
  var scale = W / (maxX - minX), H = (maxY - minY) * scale;
  var below = H * (MAP_ROOM_UNDER[box.id] || 0.17);
  function at(c) { return [(c[0] * squeeze - minX) * scale, (-c[1] - minY) * scale]; }
  function path(geometry) {
    return rings(geometry).map(function (polygon) {
      return polygon.map(function (ring) {
        return "M" + ring.map(function (c) { var p = at(c); return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z";
      }).join("");
    }).join("");
  }
  function middle(geometry) {
    var best = null, bestArea = 0;
    rings(geometry).forEach(function (polygon) {
      var ring = polygon[0].map(at), area = 0, cx = 0, cy = 0;
      for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        var cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
        area += cross; cx += (ring[j][0] + ring[i][0]) * cross; cy += (ring[j][1] + ring[i][1]) * cross;
      }
      if (Math.abs(area) > bestArea) { bestArea = Math.abs(area); best = [cx / (3 * area), cy / (3 * area)]; }
    });
    return best;
  }
  var byCousub = {}, spots = MAP_NAME_SPOTS[box.id] || {};
  named.forEach(function (item) { byCousub[item.cousub] = item; });
  var shapes = "", marks = "";
  outlines.features.forEach(function (f) {
    var item = byCousub[f.properties.cousub_geoid];
    if (item && f.properties.municipality_type === "city") {
      shapes += '<path class="map-place on" data-key="' + item.key + '" tabindex="0" role="button" aria-label="' +
        plainText(f.properties.municipality) + '" d="' + path(f.geometry) + '"></path>';
      var c = middle(f.geometry), spot = spots[item.key] || { x: 0.5, y: 1.05, side: "below" };
      item.dot = c;
      item.spot = [spot.x * W, spot.y * H];
      item.side = spot.side;
      var end = item.spot.slice(), dx = end[0] - c[0], dy = end[1] - c[1], length = Math.sqrt(dx * dx + dy * dy) || 1;
      if (spot.side === "center") { var cut = Math.min(30, length * 0.6); end = [end[0] - dx / length * cut, end[1] - dy / length * cut]; }
      marks += '<line class="map-pointer" x1="' + c[0].toFixed(1) + '" y1="' + c[1].toFixed(1) + '" x2="' + end[0].toFixed(1) +
        '" y2="' + end[1].toFixed(1) + '"></line><circle class="map-dot" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="4.5"></circle>';
    } else {
      shapes += '<path class="map-place" d="' + path(f.geometry) + '"></path>';
    }
  });
  box.style.setProperty("--ratio", (W / (H + below)).toFixed(4));
  box.innerHTML = '<div class="map-fit"><svg viewBox="0 0 ' + W + " " + (H + below).toFixed(1) + '" aria-hidden="true" focusable="false">' + shapes + marks + "</svg></div>";
  var inner = box.firstChild;
  var items = Array.prototype.slice.call(box.querySelectorAll(".map-place.on"));
  named.forEach(function (item) {
    if (!item.spot) return;
    var label = document.createElement("p");
    label.className = "map-label " + (item.side || "below");
    label.setAttribute("data-key", item.key);
    label.innerHTML = item.html;
    label.style.left = (item.spot[0] / W * 100) + "%";
    label.style.top = (item.spot[1] / (H + below) * 100) + "%";
    label.tip = item.tip;
    inner.appendChild(label);
    items.push(label);
    var shape = box.querySelector('.map-place.on[data-key="' + item.key + '"]');
    if (shape) shape.tip = item.tip;
  });
  hoverTips(box);
  return { items: items };
}

function linkPlaces(mapBox, elements) {
  var pinned = null;
  function light(key) {
    mapBox.classList.toggle("one-lit", !!key);
    elements.forEach(function (el) { el.classList.toggle("lit", !!key && el.getAttribute("data-key") === key); });
  }
  elements.forEach(function (el) {
    var key = el.getAttribute("data-key");
    function press() { pinned = pinned === key ? null : key; light(pinned || key); }
    el.addEventListener("mouseenter", function () { light(key); });
    el.addEventListener("mouseleave", function () { light(pinned); });
    el.addEventListener("focus", function () { light(key); });
    el.addEventListener("blur", function () { light(pinned); });
    el.addEventListener("click", press);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(); } });
  });
}

function shadeYears(chart, o) {
  var labels = chart.data.labels, a = labels.indexOf(o.from), b = labels.indexOf(o.to);
  if (a < 0 || b < 0) return;
  var x = chart.scales.x, area = chart.chartArea, ctx = chart.ctx;
  var left = x.getPixelForValue(a), right = Math.min(x.getPixelForValue(b) + (o.pad || 0), chart.width);
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.fillRect(left, area.top - (o.rise || 0), right - left, area.bottom - area.top + (o.rise || 0));
  ctx.restore();
}
var yearBand = {
  id: "yearBand",
  beforeDraw: function (chart, args, o) { if (o && o.from && !o.over) shadeYears(chart, o); },
  beforeDatasetsDraw: function (chart, args, o) { if (o && o.from && o.over) shadeYears(chart, o); },
};

var yearsUnderBars = {
  id: "yearsUnderBars",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.on) return;
    var ctx = chart.ctx, base = chart.chartArea.bottom, short = false;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillStyle = WCA.colors.fine;
    ctx.font = "600 12px " + WCA.font;
    chart.data.datasets.forEach(function (dataset, d) {
      chart.getDatasetMeta(d).data.forEach(function (bar) {
        if (ctx.measureText(String(dataset.label)).width > bar.getProps(["width"], true).width - 4) short = true;
      });
    });
    if (short) ctx.font = "600 11px " + WCA.font;
    chart.data.datasets.forEach(function (dataset, d) {
      var text = short ? "’" + String(dataset.label).slice(-2) : String(dataset.label);
      chart.getDatasetMeta(d).data.forEach(function (bar) { ctx.fillText(text, bar.getProps(["x"], true).x, base + 6); });
    });
    ctx.restore();
  },
};

var changeMarks = {
  id: "changeMarks",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.changes) return;
    var ctx = chart.ctx, size = 15, tall = 15;
    ctx.save();
    ctx.font = "700 " + size + "px " + WCA.font;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    o.changes.forEach(function (change, i) {
      var bars = chart.data.datasets.map(function (d, k) { return chart.getDatasetMeta(k).data[i]; }).filter(Boolean);
      if (!bars.length) return;
      var x = bars.reduce(function (sum, bar) { return sum + bar.x; }, 0) / bars.length;
      var foot = Math.min.apply(null, bars.map(function (bar) { return bar.y; })) - 22;
      var half = Math.min(32, bars.reduce(function (sum, bar) { return sum + bar.width; }, 0) * 0.3);
      var text = (change > 0 ? "+" : change < 0 ? "−" : "") + Math.abs(change).toFixed(1);
      var width = ctx.measureText(text).width, rise = change >= 0;
      var numberY = rise ? foot - size * 0.62 : foot - tall - 4 - size * 0.62;
      var base = rise ? foot - size * 1.24 - 3 : foot - tall, tip = rise ? base - tall : foot;
      ctx.fillStyle = SURFACE;
      ctx.fillRect(x - width / 2 - 3, numberY - size * 0.62, width + 6, size * 1.24);
      ctx.fillStyle = rise ? o.upText : o.downText;
      ctx.fillText(text, x, numberY + 1);
      ctx.fillStyle = rise ? o.up : o.down;
      ctx.beginPath(); ctx.moveTo(x - half, base); ctx.lineTo(x + half, base); ctx.lineTo(x, tip); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  },
};

var valuesInParts = {
  id: "valuesInParts",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.format) return;
    var ctx = chart.ctx, full = "700 " + (o.size || 15) + "px " + WCA.font, small = "700 12px " + WCA.font;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    chart.data.datasets.forEach(function (dataset, d) {
      chart.getDatasetMeta(d).data.forEach(function (bar, i) {
        var value = dataset.data[i];
        if (value === null || value === undefined) return;
        var at = bar.getProps(["x", "y", "base"], true), text = o.format(value), room = Math.abs(at.x - at.base);
        ctx.font = full;
        if (room < ctx.measureText(text).width + 10) { ctx.font = small; if (room < ctx.measureText(text).width + 6) return; }
        var fill = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[i] : dataset.backgroundColor;
        ctx.fillStyle = textOn(fill);
        ctx.fillText(text, (at.x + at.base) / 2, at.y + 1);
      });
    });
    ctx.restore();
  },
};

var districtNames = {
  id: "districtNames",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.names) return;
    var ctx = chart.ctx, area = chart.chartArea, dots = chart.getDatasetMeta(0).data;
    var focus = o.focus ? o.focus() : null, narrow = chart.width < 560, size = narrow ? 12 : 13, tall = size + 3;
    var NEAR = 12;
    ctx.save();
    ctx.textBaseline = "middle";
    var taken = [];
    if (chart.$keyBox) taken.push({ l: chart.$keyBox.left - 6, t: chart.$keyBox.top - 6, r: chart.$keyBox.right + 6, b: chart.$keyBox.bottom + 6 });
    dots.forEach(function (dot, i) { taken.push({ l: dot.x - 9, t: dot.y - 9, r: dot.x + 9, b: dot.y + 9, dot: i }); });
    function clear(box, self) {
      return !taken.some(function (t) { return t.dot !== self && t.l < box.r && t.r > box.l && t.t < box.b && t.b > box.t; });
    }
    function inside(box) { return box.l >= area.left + 2 && box.r <= chart.width - 2 && box.t >= area.top - 8 && box.b <= area.bottom + 4; }
    function spotAt(dot, side, dx, dy, width, height) {
      var left, top, upright = side === "above" || side === "below";
      if (upright) { left = dot.x - width / 2 + dx; top = side === "below" ? dot.y + 10 + dy : dot.y - 10 - height + dy; }
      else { left = side === "left" ? dot.x - dx - width : dot.x + dx; top = dot.y + dy - height / 2; }
      return { left: left, top: top, side: side, width: width, height: height,
               away: upright ? Math.abs(dy) > 6 : (Math.abs(dy) > height / 2 || dx > NEAR + 2),
               box: { l: left - 3, t: top, r: left + width + 3, b: top + height } };
    }
    var order = dots.map(function (dot, i) { return i; }).sort(function (a, b) {
      var setA = o.spots && o.spots[o.names[a]] ? 0 : 1, setB = o.spots && o.spots[o.names[b]] ? 0 : 1;
      return setA - setB || dots[a].y - dots[b].y;
    });
    var placed = [];
    order.forEach(function (i) {
      if (narrow && (!o.ends || o.ends.indexOf(i) < 0) && focus !== i) return;
      var dot = dots[i], name = o.names[i], set = !narrow && o.spots && o.spots[name];
      ctx.font = (focus === i ? "700 " : "600 ") + size + "px " + WCA.font;
      function widthOf(lines) { return Math.max.apply(null, lines.map(function (line) { return ctx.measureText(line).width; })); }
      var first = (o.sides && o.sides[name]) || (dot.x > (area.left + area.right) / 2 ? "left" : "right");
      var sides = first === "left" ? ["left", "right"] : ["right", "left"];
      var spot = null, lines = [name];
      if (set) {
        var setLines = set.lines || [name];
        var tryout = spotAt(dot, set.side || first, set.dx === undefined ? (set.side === "above" || set.side === "below" ? 0 : NEAR) : set.dx,
                            set.dy || 0, widthOf(setLines), setLines.length * tall + 2);
        if (inside(tryout.box) && clear(tryout.box, i)) { spot = tryout; lines = setLines; }
      }
      var width = widthOf([name]), height = tall + 2;
      function search(downs, aways) {
        return downs.some(function (dy) {
          return aways.some(function (dx) {
            return sides.some(function (side) {
              var tryout = spotAt(dot, side, dx, dy, width, height);
              if (!inside(tryout.box) || !clear(tryout.box, i)) return false;
              spot = tryout;
              return true;
            });
          });
        });
      }
      if (!spot) search([0, -15, 15, -30, 30, -45, 45], [NEAR, 28, 48]);
      if (!spot) search([-60, 60, -75, 75, -90, 90, 0, -30, 30], [NEAR, 28, 48, 72, 96]);
      if (!spot) {
        spot = spotAt(dot, first, NEAR, 0, width, height);
        if (!inside(spot.box)) spot = spotAt(dot, first === "left" ? "right" : "left", NEAR, 0, width, height);
      }
      taken.push(spot.box);
      placed.push({ i: i, dot: dot, lines: lines, spot: spot });
    });
    placed.forEach(function (p) {
      var s = p.spot;
      if (!s.away) return;
      var faded = focus !== null && focus !== p.i;
      var toX = s.side === "left" ? s.left + s.width + 2 : (s.side === "right" ? s.left - 2 : s.left + s.width / 2);
      var toY = s.side === "above" ? s.top + s.height : (s.side === "below" ? s.top : s.top + s.height / 2);
      var dx = toX - p.dot.x, dy = toY - p.dot.y, length = Math.hypot(dx, dy) || 1;
      ctx.strokeStyle = faded ? WCA.cssVar("--db-quiet") : WCA.colors.muted; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.dot.x + dx / length * 8, p.dot.y + dy / length * 8); ctx.lineTo(toX, toY); ctx.stroke();
    });
    placed.forEach(function (p) {
      var s = p.spot, faded = focus !== null && focus !== p.i;
      ctx.fillStyle = SURFACE;
      ctx.fillRect(s.left - 2, s.top + 1, s.width + 4, s.height - 2);
      ctx.font = (focus === p.i ? "700 " : "600 ") + size + "px " + WCA.font;
      ctx.fillStyle = faded ? WCA.colors.muted : WCA.colors.ink;
      ctx.textAlign = s.side === "left" ? "right" : (s.side === "right" ? "left" : "center");
      var x = s.side === "left" ? s.left + s.width : (s.side === "right" ? s.left : s.left + s.width / 2);
      p.lines.forEach(function (line, k) { ctx.fillText(line, x, s.top + 1 + tall * (k + 0.5) + 0.5); });
    });
    ctx.restore();
  },
};

function makeSlotBars(box, items, opts) {
  function part(tag, className) { var el = document.createElement(tag); el.className = className; return el; }
  var words = box.getAttribute("data-ref-words") || "{value}";
  var tick = opts.tick || function (v) { return v + "%"; };
  var list = box.appendChild(part("div", "hb-rows"));
  var grid = list.appendChild(part("div", "hb-grid"));
  var ref = opts.ref !== undefined ? list.appendChild(part("div", "hb-ref")) : null;
  var axis = box.appendChild(part("div", "hb-axis"));
  var rows = {}, shown = [];

  box.style.setProperty("--max", opts.max);
  var lines = "", numbers = "";
  for (var v = 0; v <= opts.max + 1e-9; v += opts.step) {
    var at = (v / opts.max * 100) + "%";
    lines += '<span style="left:' + at + '"></span>';
    numbers += '<span style="left:' + at + '">' + tick(v) + "</span>";
  }
  grid.innerHTML = lines;
  axis.innerHTML = numbers;
  if (ref) {
    ref.innerHTML = "<i></i><b></b>";
    ref.querySelector("i").style.left = (opts.ref / opts.max * 100) + "%";
    ref.querySelector("b").textContent = words.replace("{value}", (opts.refText || tick)(opts.ref));
  }

  items.forEach(function (item) {
    var row = part("div", "hb-row" + (item.className ? " " + item.className : ""));
    row.setAttribute("data-key", item.key);
    row.innerHTML = '<span class="hb-label"></span><span class="hb-track"><span class="hb-bar"><span class="hb-value"></span></span></span>';
    row.querySelector(".hb-label").textContent = item.label;
    row.querySelector(".hb-value").textContent = item.text;
    row.querySelector(".hb-track").tip = item.tip || null;
    row.style.setProperty("--v", Math.max(item.value, 0));
    list.appendChild(row);
    rows[item.key] = row;
  });

  function fit() {
    var anyTrack = list.querySelector(".hb-track");
    var width = anyTrack ? anyTrack.clientWidth : 0;
    if (!width) return;
    var size = getComputedStyle(box).getPropertyValue("--value-size").trim() || "13px";
    var refAt = ref ? opts.ref / opts.max * width : null;
    shown.forEach(function (item) {
      var row = rows[item.key], value = row.querySelector(".hb-value");
      var text = textWidth(item.text, "700 " + size) + 2;
      var bar = Math.max(item.value, 0) / opts.max * width;
      var out = bar < text + 14;
      row.classList.toggle("out", out);
      value.style.color = out ? "" : textOn(getComputedStyle(row).getPropertyValue("--hue").trim());
      var shift = 4;
      if (out && refAt !== null && refAt > bar + shift - 5 && refAt < bar + shift + text + 8 + 5) shift = refAt - bar + 6;
      value.style.setProperty("--shift", shift + "px");
    });
    if (ref) {
      var label = ref.querySelector("b"), half = label.offsetWidth / 2;
      label.style.left = Math.min(Math.max(refAt, half), Math.max(width - half, half)) + "px";
    }
  }

  function show(keys) {
    shown = items.filter(function (item) { return keys.indexOf(item.key) >= 0; });
    box.classList.toggle("many", shown.length > (opts.few || 4));
    list.style.setProperty("--shown", shown.length);
    var slot = 0;
    items.forEach(function (item) {
      var on = keys.indexOf(item.key) >= 0, row = rows[item.key];
      row.style.setProperty("--slot", slot);
      row.classList.toggle("away", !on);
      if (on) slot++;
    });
    fit();
  }

  whenLayoutChanges(fit, box);
  hoverTips(box);
  return { list: list, show: show };
}

var ANIMATION_SETTINGS = { delay: undefined, duration: 0, easing: "linear", fn: undefined, from: undefined, loop: undefined, to: undefined, type: undefined };
function moveChart(chart, ms, easing) {
  if (STILL || !ms) { chart.options.animation = false; chart.update(); return; }
  var off = Chart.defaults.animation;
  Chart.defaults.animation = ANIMATION_SETTINGS;
  chart.options.animation = { duration: ms, easing: easing || "easeInOutQuad" };
  try { chart.update(); } finally { Chart.defaults.animation = off; }
}

var columnValues = {
  id: "columnValues",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.text) return;
    var slim = o.narrow && chart.width < o.narrow;
    var write = (slim && o.narrowText) ? o.narrowText : o.text;
    var size = (slim && o.narrowSize) ? o.narrowSize : (typeof o.size === "function" ? o.size(chart.width) : (o.size || 13));
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = (o.weight || "700") + " " + size + "px " + WCA.font;
    ctx.textAlign = "center";
    ctx.strokeStyle = SURFACE; ctx.lineWidth = 3; ctx.lineJoin = "round";
    chart.data.datasets.forEach(function (dataset, d) {
      if (!chart.isDatasetVisible(d)) return;
      chart.getDatasetMeta(d).data.forEach(function (bar, i) {
        var text = write(d, i);
        if (text === null || text === undefined) return;
        var at = bar.getProps(["x", "y", "base", "width"], false);
        var tall = at.base - at.y;
        if (!(tall > 2)) return;
        var fill = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[i] : dataset.backgroundColor;
        var inside = o.place === "inside" && at.width >= ctx.measureText(text).width + 8 && tall >= size + 12 + (o.keep || 0);
        if (inside) {
          ctx.textBaseline = "top";
          ctx.fillStyle = textOn(fill);
          ctx.fillText(text, at.x, at.y + 7);
        } else {
          ctx.textBaseline = "bottom";
          ctx.strokeText(text, at.x, at.y - 4);
          ctx.fillStyle = WCA.colors.ink;
          ctx.fillText(text, at.x, at.y - 4);
        }
      });
    });
    ctx.restore();
  },
};

var footWords = {
  id: "footWords",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.lines) return;
    var ctx = chart.ctx, size = o.size || 12, tall = size + 2, asked = 0, fit = true;
    ctx.save();
    ctx.font = "600 " + size + "px " + WCA.font;
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    chart.data.datasets.forEach(function (dataset, d) {
      if (!chart.isDatasetVisible(d)) return;
      chart.getDatasetMeta(d).data.forEach(function (bar, i) {
        var lines = o.lines(d, i);
        if (!lines) return;
        asked++;
        var now = bar.getProps(["x", "y", "base", "width"], false);
        var end = bar.getProps(["y", "base", "width"], true);
        var wide = Math.max.apply(null, lines.map(function (line) { return ctx.measureText(line).width; }));
        var need = lines.length * tall + 6 + (o.keep || 0);
        if (end.width < wide + 6 || end.base - end.y < need) { fit = false; return; }
        if (now.base - now.y < need) return;
        var fill = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[i] : dataset.backgroundColor;
        ctx.fillStyle = textOn(fill);
        lines.forEach(function (line, k) { ctx.fillText(line, now.x, now.base - 4 - (lines.length - 1 - k) * tall); });
      });
    });
    ctx.restore();
    if (o.onFit && asked) o.onFit(fit);
  },
};

var CMAP_FLAGS = { plain: 0, small: 1, tooFew: 2, atLeast: 3, tooWide: 4 };
var cmap = { ready: false, measure: null, choice: null, kind: null, kindChoice: null, year: 0, picked: {}, view: "time",
             filters: [], zoomed: false, said: "", chart: null, drawnLayer: null, touch: false,
             only: null, show: { county: false, state: false }, group: null };

function drawCommunityMap(data) {
  if (!data.map) return;
  loadGeography().then(function (outlines) {
    cmap.map = data.map;
    cmap.outlines = outlines;
    cmap.colors = [1, 2, 3, 4, 5].map(function (i) { return WCA.cssVar("--cmap-" + i); });
    cmap.paleColors = cmap.colors.map(function (color) { return cmapPale(color, CMAP_FADE); });
    cmap.twoSided = ["down-3", "down-2", "down-1", "up-1", "up-2", "up-3"].map(function (n) { return WCA.cssVar("--cmap-" + n); });
    cmap.paleTwoSided = cmap.twoSided.map(function (color) { return cmapPale(color, CMAP_FADE); });
    cmap.hues = { places: [1, 2, 3, 4].map(function (i) { return WCA.cssVar("--cmap-place-" + i); }),
                  county: WCA.cssVar("--cmap-county"), state: WCA.cssVar("--cmap-state"), none: WCA.cssVar("--cmap-none"),
                  band: WCA.cssVar("--cmap-band") };
    cmap.measures = {};
    data.map.measures.forEach(function (m) { if (m.shown) cmap.measures[m.id] = m; });
    cmap.kinds = {};
    data.map.kinds.forEach(function (k) { cmap.kinds[k.id] = k; cmap.picked[k.id] = []; });
    cmapProject();
    cmapBuild();
    cmapChoose(data.map.first.measure, {});
    cmapReadLink();
    cmap.ready = true;
    cmapShow();
    window.addEventListener("hashchange", function () {
      if (location.hash.indexOf("#map?") === 0 && location.hash !== cmap.link) { cmapReadLink(); cmapShow(); }
    });
    whenLayoutChanges(function () { cmapFit(); cmapMarks(); }, document.getElementById("cmap-card"));
    if (location.hash.indexOf("#map") === 0) landOnMap();
  });
}

function landOnMap() {
  var top = document.getElementById("cmap-top");
  if (!top || document.getElementById("map").hidden) return;
  var nav = document.querySelector(".chapter-nav");
  var y = top.getBoundingClientRect().top + window.scrollY - (nav ? nav.offsetHeight : 0);
  try { window.scrollTo({ top: y, behavior: "instant" }); } catch (error) { window.scrollTo(0, y); }
}

function cmapIsTrend() { return !!cmap.measure.countywide; }
function cmapHasRanges() { return cmapIsTrend() && cmap.measure.series.length > 1 && cmap.measure.series.some(function (line) { return line.low; }); }
function cmapVariant() { return cmap.measure.variants.filter(function (v) { return v.id === cmap.choice; })[0]; }
function cmapPlaces(kind) { return cmap.map.places[kind || cmap.kind] || {}; }
function cmapHas(table, name) { return Object.prototype.hasOwnProperty.call(table, name); }
function cmapSeries(variantId, kind, place) {
  var numbers = cmap.measure.numbers[variantId];
  return numbers && numbers[kind] ? numbers[kind][place] || null : null;
}
function cmapEntry(place, variantId, year, asStored) {
  variantId = variantId || cmap.choice;
  var series = place === "county" || place === "state" ? cmap.measure[place][variantId] : cmapSeries(variantId, cmap.kind, place);
  var entry = series ? series[year === undefined ? cmap.year : year] || null : null;
  return asStored ? entry : cmapKnown(entry);
}
function cmapKnown(entry) {
  if (!CMAP_TOO_WIDE_PTS || !entry || cmap.measure.unit !== "%") return entry;
  var range = cmapRange(entry);
  return range && range[1] - range[0] >= CMAP_TOO_WIDE_PTS ? [null, CMAP_FLAGS.tooWide] : entry;
}
function cmapValue(entry) { return entry && entry[0] !== null && entry[0] !== undefined ? entry[0] : null; }
function cmapFlag(entry) { return entry ? entry[1] || 0 : 0; }
function cmapField(entry, name) {
  var i = cmap.measure.fields.indexOf(name);
  return entry && i >= 0 && entry[i] !== undefined ? entry[i] : null;
}
function cmapKindsOf(measure) {
  if (measure.countywide) return [];
  return cmap.map.kinds.filter(function (k) { return (measure.shown_kinds ? measure.shown_kinds.indexOf(k.id) >= 0 : k.shown) && measure.kinds.indexOf(k.id) >= 0; }).map(function (k) { return k.id; });
}
function cmapPicked() {
  if (cmapIsTrend()) return [];
  return (cmap.picked[cmap.kind] || []).filter(function (key) { return key && cmapHas(cmapPlaces(), key); });
}
function cmapSlot(key) { return (cmap.picked[cmap.kind] || []).indexOf(key); }

function cmapEntryControl(m) {
  if (m.countywide) return -1;
  for (var c = 0; c < m.controls.length; c++) if (m.controls[c].style === "buttons" && !m.controls[c].by) return c;
  return -1;
}
function cmapFilterControls(m) {
  if (m.countywide) return [];
  var entry = cmapEntryControl(m), list = [];
  m.controls.forEach(function (control, c) { if (c !== entry) list.push(c); });
  return list;
}
function cmapAllOption(control) {
  for (var i = 0; i < control.options.length; i++) if (control.options[i].all) return i;
  return 0;
}
function cmapFilterName(m, c) {
  return (m.filter_names || {})[c] || capitalize(m.controls[c].by || "choice");
}

function cmapChoose(measureId, keep) {
  keep = keep || {};
  var measure = cmapHas(cmap.measures, measureId) ? cmap.measures[measureId] : cmap.measures[cmap.map.first.measure];
  cmap.measure = measure;
  if (measure.countywide) {
    cmap.choice = measure.series.some(function (line) { return line.id === keep.choice; }) ? keep.choice : "";
    cmap.filters = cmap.choice && cmapHasRanges() ? ["series"] : [];
  } else {
    cmap.choice = measure.variants.some(function (v) { return v.id === keep.choice; }) ? keep.choice : measure.variants[0].id;
    var kinds = cmapKindsOf(measure);
    cmap.kind = kinds.indexOf(keep.kind) >= 0 ? keep.kind : (kinds.indexOf(cmap.kindChoice) >= 0 ? cmap.kindChoice : kinds[0]);
    var at = cmapVariant().at, was = keep.filters || [];
    cmap.filters = cmapFilterControls(measure).filter(function (c) { return was.indexOf(c) >= 0 || at[c] !== cmapAllOption(measure.controls[c]); });
  }
  var span = cmapYearSpan(), year = measure.countywide ? -1 : measure.years.indexOf(keep.year);
  cmap.year = year >= 0 ? Math.max(span[0], Math.min(span[1], year)) : span[1];
  if (cmapViews().indexOf(cmap.view) < 0) cmap.view = cmapViews()[0];
}
function cmapYearSpan() {
  var m = cmap.measure, first = Infinity, last = -1;
  function look(series) {
    (series || []).forEach(function (entry, i) {
      var value = m.countywide ? entry : cmapValue(entry);
      if (value !== null && value !== undefined) { if (i < first) first = i; if (i > last) last = i; }
    });
  }
  if (m.countywide) m.series.forEach(function (line) { look(line.values); });
  else {
    var places = (m.numbers[cmap.choice] || {})[cmap.kind] || {};
    Object.keys(places).forEach(function (key) { look(places[key]); });
  }
  return last < 0 ? [0, m.years.length - 1] : [first, last];
}
function cmapViews() {
  if (cmapIsTrend()) return ["time"];
  var views = cmapGroups().length ? ["time", "places", "groups"] : ["time", "places"];
  return cmap.measure.years.length > 1 ? views : views.slice(1);
}
function cmapPick(key) {
  if (cmapIsTrend() || !cmapHas(cmapPlaces(), key)) return;
  var slots = cmap.picked[cmap.kind], at = slots.indexOf(key);
  cmap.said = "";
  if (at >= 0) { slots[at] = null; cmap.only = null; }
  else {
    var free = -1;
    for (var i = 0; i < CMAP_MOST_PLACES; i++) if (!slots[i] && free < 0) free = i;
    if (free < 0) cmap.said = CMAP_WORDS.full;
    else { slots[free] = key; cmap.only = null; }
  }
  cmapShow();
}

function cmapLinkTo(view) {
  var parts = ["measure=" + view.measure, "for=" + view.choice];
  if (view.kind) parts.push("places=" + view.kind);
  if (view.year) parts.push("year=" + view.year);
  if (view.places && view.places.length) parts.push("place=" + view.places.map(encodeURIComponent).join(","));
  if (view.view && view.view !== "time") parts.push("view=" + view.view);
  if (view.view === "groups" && view.only) parts.push("only=" + encodeURIComponent(view.only));
  if (view.view === "groups" && view.show && view.show.length) parts.push("show=" + view.show.join(","));
  if (view.view === "groups" && view.group) parts.push("group=" + encodeURIComponent(view.group));
  return "#map?" + parts.join("&");
}
function cmapWriteLink() {
  var picked = cmapPicked();
  cmap.link = cmapLinkTo({ measure: cmap.measure.id, choice: cmap.choice, kind: cmapIsTrend() ? null : cmap.kind,
                           year: cmap.measure.years[cmap.year], places: picked, view: cmap.view,
                           only: picked.length > 1 && picked.indexOf(cmap.only) >= 0 ? cmap.only : null,
                           show: picked.length ? ["county", "state"].filter(function (who) { return cmap.show[who]; }) : [],
                           group: cmapFocus() ? cmap.group : null });
  if (!document.getElementById("map").hidden && location.hash !== cmap.link) history.replaceState(null, "", cmap.link);
}
function cmapReadLink() {
  var query = location.hash.split("?")[1];
  if (location.hash.indexOf("#map") !== 0 || !query) return;
  var asked = {};
  query.split("&").forEach(function (pair) { var p = pair.split("="); asked[p[0]] = decodeURIComponent(p[1] || ""); });
  var kind = asked.places, places = asked.place ? asked.place.split(",") : [];
  if (asked["with"]) places.push(asked["with"]);
  if (kind === "villages" || (kind === "towns" && !(cmapHas(cmap.measures, asked.measure) && cmapKindsOf(cmap.measures[asked.measure]).indexOf("towns") >= 0))) {
    kind = "municipal";
    places = places.map(cmapOldPlace);
  }
  cmapOpen({ measure: asked.measure, choice: asked["for"], kind: kind, year: asked.year, places: places,
             view: asked.view === "table" ? "places" : asked.view,
             only: asked.only, show: asked.show ? asked.show.split(",") : [], group: asked.group });
}
function cmapOpen(view) {
  cmap.said = "";
  var asked = cmapHas(cmap.measures, view.measure) ? cmap.measures[view.measure] : null;
  cmap.kindChoice = view.kind && cmapHas(cmap.kinds, view.kind) && (cmap.kinds[view.kind].shown || (asked && cmapKindsOf(asked).indexOf(view.kind) >= 0)) ? view.kind : null;
  cmap.view = view.view || "time";
  cmapChoose(view.measure, { choice: view.choice, kind: view.kind, year: view.year });
  if (!cmapIsTrend() && view.places) {
    var here = cmapPlaces(), kept = [];
    view.places.forEach(function (key) { if (key && cmapHas(here, key) && kept.indexOf(key) < 0 && kept.length < CMAP_MOST_PLACES) kept.push(key); });
    cmap.picked[cmap.kind] = kept;
  }
  cmap.only = !cmapIsTrend() && view.only && (cmap.picked[cmap.kind] || []).indexOf(view.only) >= 0 ? view.only : null;
  cmap.show = { county: false, state: false };
  (view.show || []).forEach(function (who) { if (cmapHas(cmap.show, who)) cmap.show[who] = true; });
  cmap.group = /^(all|\d+-\d+)$/.test(view.group || "") ? view.group : null;
}
function cmapOldPlace(key) {
  if (!key || cmapHas(cmapPlaces("municipal"), key)) return key || null;
  var twin = cmap.outlines.features.filter(function (f) {
    var p = f.properties;
    return p.cousub_geoid === key && p.place_geoid && (p.municipality_type === "city" || p.municipality_type === "town/village");
  })[0];
  return twin ? twin.properties.place_geoid : null;
}

function cmapNumber(value) {
  var m = cmap.measure;
  if (value === null || value === undefined) return "no number";
  if (m.unit === "$") return "$" + Math.round(value).toLocaleString("en-US");
  var text = Number(m.two_sided ? Math.abs(value) : value).toLocaleString("en-US", { minimumFractionDigits: m.decimals, maximumFractionDigits: m.decimals });
  if (m.two_sided && Number(text.replace(/,/g, "")) !== 0) text = (value > 0 ? "+" : "−") + text;
  return m.unit === "%" ? text + "%" : text;
}
function cmapShort(entry) {
  if (cmapValue(entry) === null) return cmapFlag(entry) === CMAP_FLAGS.tooFew ? "too few to report" : cmapFlag(entry) === CMAP_FLAGS.tooWide ? "too few surveyed" : "no number";
  return cmapNumber(entry[0]) + (cmapFlag(entry) === CMAP_FLAGS.atLeast && cmap.measure.unit === "$" ? "+" : "");
}
function cmapRange(entry) {
  var value = cmapValue(entry), margin = cmapField(entry, "e");
  if (value === null || margin === null || cmapFlag(entry) === CMAP_FLAGS.atLeast) return null;
  var low = Math.max(0, value - margin), high = value + margin;
  if (cmap.measure.unit === "%") high = Math.min(100, high);
  return [low, high];
}
function cmapRangeWords(range) {
  if (!range) return "";
  if (cmap.measure.unit === "%" && range[0] <= 0 && range[1] >= 100) return CMAP_WORDS.rangeAll;
  return CMAP_WORDS.range.replace("{low}", cmapNumber(range[0])).replace("{high}", cmapNumber(range[1]));
}
function cmapTag(key) {
  var place = cmapPlaces()[key];
  if (!place || !place.estimate || !cmap.measure.town_areas) return "";
  return cmap.measure.town_areas === "town-wide" ? "town-wide" : "est.";
}
function cmapAbout(key, variantId, name) {
  var m = cmap.measure, entry = cmapEntry(key, variantId), value = cmapValue(entry), flag = cmapFlag(entry);
  var place = key === "county" ? { name: "Westchester" } : key === "state" ? { name: m.state_name || "New York State" } : cmapPlaces()[key];
  var variant = m.variants.filter(function (v) { return v.id === (variantId || cmap.choice); })[0];
  var lines = ["<strong>" + plainText(name || place.name) + "</strong>"];
  if (value === null) {
    lines.push(flag === CMAP_FLAGS.tooFew ? CMAP_WORDS.tooFew : flag === CMAP_FLAGS.tooWide ? CMAP_WORDS.rangeAll : CMAP_WORDS.none.replace("{year}", cmapYearName()));
    return lines.join("<br>");
  }
  var tag = cmapTag(key);
  lines.push("<b>" + cmapShort(entry) + "</b>" + (m.per ? " " + plainText(m.per) : "") + (tag ? " · " + tag : ""));
  var range = cmapRangeWords(cmapRange(entry));
  if (range) lines.push(range);
  if (m.counts_on_hover) lines = lines.concat(cmapCounts(entry, variant));
  lines = lines.concat(cmapDetails(entry).map(plainText));
  if (flag === CMAP_FLAGS.atLeast) lines.push(m.unit === "$" ? CMAP_WORDS.orMore : CMAP_WORDS.atLeast);
  if (m.over_100 && value > 100) lines.push(plainText(m.over_100));
  if (flag === CMAP_FLAGS.small && m.caution && cmapField(entry, "e") === null) lines.push(plainText(m.caution));
  if (tag) lines.push(plainText(cmap.map.town_area_words[m.town_areas === "town-wide" ? "town-wide" : place.estimate]));
  if (variant && variant.note) lines.push(plainText(variant.note));
  return lines.join("<br>");
}
function cmapCounts(entry, variant) {
  var n = cmapField(entry, "n"), d = cmapField(entry, "d");
  return variant && variant.counts && n !== null && d !== null ? [plainText(variant.counts.replace("{n}", WCA.fmt.count(n)).replace("{d}", WCA.fmt.count(d)))] : [];
}
function cmapDetails(entry) {
  var out = [];
  (cmap.measure.details || []).forEach(function (words) {
    var missing = false;
    var text = words.replace(/\{(\w+)\}/g, function (all, name) {
      var value = cmapField(entry, name);
      if (value === null) missing = true;
      return value === null ? "" : Number(value).toLocaleString("en-US", { maximumFractionDigits: 1 });
    });
    if (!missing) out.push(text);
  });
  return out;
}
function cmapYearName(i) { return cmap.measure.year_labels[i === undefined ? cmap.year : i]; }
function cmapYearShort(i) {
  var label = cmap.measure.year_labels[i];
  var span = /^(\d{4})–(\d{4})$/.exec(label);
  if (span) return span[1].slice(2) + "–" + span[2].slice(2);
  var school = /^(\d{4})–(\d{2})$/.exec(label);
  if (school) return school[1].slice(2) + "–" + school[2];
  var month = /^([A-Z][a-z]+) (\d{4})$/.exec(label);
  if (month) return month[1].slice(0, 3) + " " + month[2];
  return label;
}
function cmapKeep(text) { return '<span class="cmap-keep">' + plainText(text) + "</span>"; }
function cmapShortName(key, kind) { var place = cmapPlaces(kind)[key]; return place.short || place.name; }
function cmapYearsAre() {
  var label = cmap.measure.year_labels[cmap.measure.year_labels.length - 1];
  return /^\d{4}–\d{4}$/.test(label) ? CMAP_WORDS.fiveYears : /^\d{4}–\d{2}$/.test(label) ? CMAP_WORDS.schoolYears : CMAP_WORDS.years;
}
function cmapAxisWords() {
  var m = cmap.measure, own = m.axis, c = cmapEntryControl(m);
  if (Array.isArray(own)) own = own[c >= 0 ? cmapVariant().at[c] : 0];
  return own || m.name;
}

function cmapBuild() {
  var map = cmap.map;

  var subjects = document.getElementById("cmap-subjects");
  subjects.innerHTML = map.groups.map(function (group) {
    return '<button type="button" class="cmap-subject" data-subject="' + group.id + '" aria-pressed="false">' + plainText(group.name) + "</button>";
  }).join("");
  subjects.addEventListener("click", function (e) {
    var button = e.target.closest("button[data-subject]");
    if (!button) return;
    var first = map.measures.filter(function (m) { return m.group === button.getAttribute("data-subject") && m.button && cmap.measures[m.id]; })[0];
    if (first) { cmap.said = ""; cmap.group = null; cmapChoose(first.id, {}); cmapShow(); }
  });

  document.getElementById("cmap-fields").addEventListener("change", function (e) {
    var el = e.target, value = el.value;
    cmap.said = "";
    if (el.id === "cmap-measure") {
      var parts = value.split("|");
      cmap.group = null;
      cmapChoose(parts[0], {});
      if (parts.length > 1) cmapSetControl(cmapEntryControl(cmap.measure), Number(parts[1]));
    } else if (el.id === "cmap-add") {
      if (!value) return;
      var filter = value.split(":");
      if (filter[0] === "series") { cmap.filters = ["series"]; cmap.choice = filter[1]; }
      else { cmap.filters.push(Number(filter[0])); cmapSetControl(Number(filter[0]), Number(filter[1])); }
    } else if (el.hasAttribute("data-control")) cmapSetControl(Number(el.getAttribute("data-control")), Number(value));
    else if (el.id === "cmap-series") cmap.choice = value;
    else if (el.id === "cmap-kind") {
      cmap.kindChoice = value;
      cmap.only = null;
      cmapChoose(cmap.measure.id, { choice: cmap.choice, kind: value, year: cmap.measure.years[cmap.year], filters: cmap.filters });
    } else if (el.id === "cmap-year") cmap.year = Number(value);
    else if (el.id === "cmap-compare") {
      if (value === "none") { cmap.picked[cmap.kind] = []; cmap.only = null; cmapShow(); }
      else if (value === "zoom") { cmap.zoomed = !cmap.zoomed; cmapShow(); }
      else if (value) cmapPick(value);
      return;
    }
    cmapShow();
  });

  document.getElementById("cmap-view").addEventListener("change", function (e) { cmap.said = ""; cmap.view = e.target.value; cmapShow(); });

  var chartKey = document.getElementById("cmap-chart-key");
  hoverTips(chartKey);
  chartKey.addEventListener("click", function (e) {
    var button = e.target.closest("button[data-who]");
    if (!button) return;
    var who = button.getAttribute("data-who"), focused = document.activeElement === button;
    if (who === "county" || who === "state") cmap.show[who] = !cmap.show[who];
    else cmap.only = cmap.only === who ? null : who;
    WCA.tooltip.hide();
    cmapGroupsSwitch();
    Array.prototype.forEach.call(chartKey.querySelectorAll("button[data-who]"), function (again) {
      if (focused && again.getAttribute("data-who") === who) again.focus({ preventScroll: true });
    });
  });

  var chartCanvas = document.getElementById("cmap-chart");
  chartCanvas.addEventListener("click", function (e) { var item = cmapGroupAtEvent(e); if (item) cmapGroupClick(item); });
  chartCanvas.addEventListener("mousemove", cmapGroupHover);
  chartCanvas.addEventListener("mouseleave", function () { if (cmap.groupTip) { cmap.groupTip = false; WCA.tooltip.hide(); } });

  var box = document.getElementById("cmap-map");
  hoverTips(box);
  box.addEventListener("pointerdown", function (e) { cmap.touch = e.pointerType !== "mouse"; });
  box.addEventListener("click", function (e) {
    var shape = e.target.closest("[data-place]");
    if (!shape) return;
    var key = shape.getAttribute("data-place");
    cmapPick(key);
    if (cmap.touch) {
      WCA.tooltip.show(cmapAbout(key), e.clientX, e.clientY);
      clearTimeout(cmap.tipTimer);
      cmap.tipTimer = setTimeout(WCA.tooltip.hide, CMAP_TAP_MS);
    }
  });
  hoverTips(document.getElementById("cmap-lead"));

  document.getElementById("cmap-more").addEventListener("change", function (e) {
    var job = e.target.value;
    e.target.value = "";
    if (job === "about" || job === "cite") { cmap.open = cmap.open === job ? "" : job; cmapMore(); cmapFit(); cmapMarks(); }
    if (job === "link") cmapCopy(cmapAddress(), document.getElementById("cmap-done"), "");
    if (job === "numbers") cmapDownloadNumbers();
    if (job === "picture") cmapDownloadPicture();
  });
  document.getElementById("cmap-more-box").addEventListener("click", function (e) {
    if (e.target.closest("[data-copy]")) cmapCopy(document.getElementById("cmap-more-text").textContent, document.getElementById("cmap-done"), "");
    if (e.target.closest("[data-close]")) { cmap.open = ""; cmapMore(); cmapFit(); cmapMarks(); }
  });
}

function cmapSetControl(control, option) {
  var now = cmapVariant().at.slice(), variants = cmap.measure.variants;
  now[control] = option;
  var found = variants.filter(function (v) { return v.at.join() === now.join(); })[0] ||
              variants.filter(function (v) { return v.at[control] === option && v.at.every(function (a, i) { return i === control || a === 0; }); })[0] ||
              variants.filter(function (v) { return v.at[control] === option; })[0];
  if (!found) return;
  var year = cmap.measure.years[cmap.year], wasLatest = cmap.year === cmapYearSpan()[1];
  cmap.choice = found.id;
  var span = cmapYearSpan(), at = cmap.measure.years.indexOf(year);
  cmap.year = wasLatest ? span[1] : Math.max(span[0], Math.min(span[1], at));
  if (cmapViews().indexOf(cmap.view) < 0) cmap.view = cmapViews()[0];
}

function cmapEntries(group) {
  var list = [];
  cmap.map.measures.forEach(function (m) {
    if (m.group !== group || !m.button || !cmap.measures[m.id]) return;
    var own = m.entries, c = cmapEntryControl(m);
    if (m["switch"]) m["switch"].forEach(function (other, i) { list.push({ value: other.measure, words: own ? own[i] : other.name }); });
    else if (c >= 0) m.controls[c].options.forEach(function (option, i) { list.push({ value: m.id + "|" + i, words: own ? own[i] : m.button + ": " + option.name }); });
    else list.push({ value: m.id, words: m.button, countywide: !!m.countywide });
  });
  return list;
}

function cmapFields() {
  var m = cmap.measure, html = "";
  var home = m.button ? m : cmap.measures[(m["switch"] || [{}])[0].measure] || m;
  Array.prototype.forEach.call(document.querySelectorAll("#cmap-subjects button"), function (button) {
    button.setAttribute("aria-pressed", button.getAttribute("data-subject") === home.group);
  });
  function option(value, words, chosen) { return '<option value="' + plainText(value) + '"' + (chosen ? " selected" : "") + ">" + plainText(words) + "</option>"; }
  function field(caption, attrs, options, extra) {
    return '<label class="cmap-field' + (extra || "") + '"><span>' + plainText(caption) + '</span><select class="cmap-select" ' + attrs + ">" + options + "</select></label>";
  }

  var entries = cmapEntries(home.group), c = cmapEntryControl(m);
  var now = c >= 0 ? m.id + "|" + cmapVariant().at[c] : m.id;
  var mapped = entries.filter(function (e) { return !e.countywide; }), whole = entries.filter(function (e) { return e.countywide; });
  html += field(CMAP_WORDS.measure, 'id="cmap-measure"',
                mapped.map(function (e) { return option(e.value, e.words, e.value === now); }).join("") +
                (whole.length ? '<optgroup label="' + CMAP_WORDS.countywide + '">' + whole.map(function (e) { return option(e.value, e.words, e.value === now); }).join("") + "</optgroup>" : ""), " measure");

  if (m.countywide) {
    if (cmapHasRanges()) {
      var name = m.filter_names && m.filter_names.series || CMAP_WORDS.line;
      if (cmap.filters.length) {
        html += field(name, 'id="cmap-series"', option("", CMAP_WORDS.everyLine, !cmap.choice) + m.series.map(function (line) { return option(line.id, line.name, line.id === cmap.choice); }).join(""));
      } else {
        html += field(CMAP_WORDS.filter, 'id="cmap-add"', option("", CMAP_WORDS.addFilter, true) + '<optgroup label="' + plainText(name) + '">' +
                      m.series.map(function (line) { return option("series:" + line.id, line.name); }).join("") + "</optgroup>", " add");
      }
    }
  } else {
    var at = cmapVariant().at, left = "";
    cmapFilterControls(m).forEach(function (ci) {
      var control = m.controls[ci], added = cmap.filters.indexOf(ci) >= 0, all = cmapAllOption(control), group = null, options = "";
      var sets = control.options.filter(function (o) { return o.set; }).map(function (o) { return o.set; }).filter(function (set, i, list) { return list.indexOf(set) === i; });
      var named = (m.filter_names || {})[ci];
      control.options.forEach(function (o, i) {
        if (!added && i === all) return;
        var set = sets.length > 1 ? o.set || null : added ? null : named || sets[0] || cmapFilterName(m, ci);
        if (set !== group) { if (group) options += "</optgroup>"; group = set; if (group) options += '<optgroup label="' + plainText(group) + '">'; }
        options += option(added ? i : ci + ":" + i, o.name, added && at[ci] === i);
      });
      if (group) options += "</optgroup>";
      if (added) html += field(cmapFilterName(m, ci), 'data-control="' + ci + '"', options);
      else left += options;
    });
    if (left) html += field(CMAP_WORDS.filter, 'id="cmap-add"', option("", CMAP_WORDS.addFilter, true) + left, " add");
  }

  var what = html;
  html = "";

  var kinds = cmapKindsOf(m);
  if (kinds.length > 1) html += field(CMAP_WORDS.mapBy, 'id="cmap-kind"', kinds.map(function (id) { return option(id, cmap.kinds[id].name, id === cmap.kind); }).join(""));
  var span = cmapYearSpan(), years = "";
  for (var i = span[1]; i >= span[0]; i--) years += option(i, cmapYearName(i), i === cmap.year);
  if (span[1] > span[0] && !m.countywide) html += field(CMAP_WORDS.year, 'id="cmap-year"', years);

  if (!m.countywide) {
    var places = cmapPlaces(), picked = cmapPicked(), full = picked.length >= CMAP_MOST_PLACES;
    var keys = Object.keys(places).sort(function (a, b) { return places[a].name.localeCompare(places[b].name); });
    var compare = option("", !picked.length ? CMAP_WORDS.compareNone : full ? CMAP_WORDS.compareFull : CMAP_WORDS.compareMore, true);
    if (picked.length) compare += '<optgroup label="' + CMAP_WORDS.compareRemove + '">' + picked.map(function (key) { return option(key, places[key].name); }).join("") +
                                  (picked.length > 1 ? option("none", CMAP_WORDS.compareClear) : "") + "</optgroup>";
    if (picked.length && CMAP_ZOOM) compare += '<optgroup label="' + CMAP_WORDS.zoomGroup + '">' + option("zoom", cmap.zoomed ? CMAP_WORDS.zoomOut : CMAP_WORDS.zoomIn) + "</optgroup>";
    if (!full) compare += '<optgroup label="' + plainText(capitalize(cmap.kinds[cmap.kind].many)) + '">' +
                          keys.filter(function (key) { return picked.indexOf(key) < 0; }).map(function (key) { return option(key, places[key].name); }).join("") + "</optgroup>";
    html += field(CMAP_WORDS.compare, 'id="cmap-compare"', compare, " compare");
  }

  document.getElementById("cmap-fields").innerHTML = what + (html ? '<div class="cmap-fields-end">' + html + "</div>" : "");

  var views = cmapViews(), pick = document.getElementById("cmap-view");
  pick.hidden = views.length < 2;
  pick.innerHTML = views.map(function (view) { return option(view, CMAP_WORDS.chart + ": " + CMAP_WORDS.views[view], view === cmap.view); }).join("");
}

function cmapShow() {
  var card = document.getElementById("cmap-card"), picks = cmapPicked().length;
  if (!picks) cmap.zoomed = false;
  cmapFields();
  card.classList.toggle("is-trend", cmapIsTrend());
  card.classList.toggle("no-map", cmapIsTrend() && !CMAP_TREND_MAP);
  card.classList.toggle("view-groups", cmap.view === "groups" && !cmapIsTrend());
  card.classList.toggle("group-focus", !!cmapFocus());
  var said = document.getElementById("cmap-said");
  said.textContent = cmap.said || "";
  said.hidden = !cmap.said;
  cmapLead();
  cmapMap();
  cmapLegend();
  cmapNote();
  cmapMore();
  cmapTable();
  cmapWriteLink();
  cmapChartKey();
  cmapFit();
  cmapMarks();
  cmapChart();
}

function cmapFit() {
  var card = document.getElementById("cmap-card"), body = card.querySelector(".cmap-body");
  if (document.getElementById("map").hidden) return;
  var nav = document.querySelector(".chapter-nav");
  var above = body.getBoundingClientRect().top - document.getElementById("cmap-top").getBoundingClientRect().top;
  var room = window.innerHeight - (nav ? nav.offsetHeight : 0) - above - CMAP_FOOT_PX;
  var height = Math.max(CMAP_HEIGHT.least, Math.min(CMAP_HEIGHT.most, room));
  var rows = cmap.view === "groups" && !cmapIsTrend() ? cmapGroupRows() : 0;
  if (rows) {
    var rest = card.querySelector(".cmap-right").getBoundingClientRect().height - document.getElementById("cmap-chart-box").getBoundingClientRect().height;
    height = Math.max(height, Math.ceil(rest + rows * CMAP_GROUP_ROW_PX + CMAP_GROUP_AXIS_PX));
  }
  card.style.setProperty("--cmap-h", Math.round(height) + "px");
}

function cmapNote() {
  var m = cmap.measure, notes = [];
  if (m.countywide) {
    if (cmapHasRanges() && cmap.choice) notes.push(CMAP_WORDS.band);
    if (m.note) notes.push(m.note);
  } else {
    if (m.fields.indexOf("e") >= 0) notes.push(CMAP_WORDS.noteRange);
    if (cmap.kind === "municipal" && m.town_areas) notes.push(m.town_areas === "town-wide" ? CMAP_WORDS.noteTownWide : CMAP_WORDS.noteEstimate);
  }
  var note = document.getElementById("cmap-note");
  note.textContent = notes.join(" ");
  note.hidden = !notes.length;
  var span = cmapYearSpan(), years = span[0] === span[1] ? cmapKeep(cmapYearName(span[1])) : cmapKeep(cmapYearName(span[0])) + " to " + cmapKeep(cmapYearName(span[1]));
  document.getElementById("cmap-source").innerHTML = "Source: " + plainText(m.source.replace(/\.$/, "")) + ", " + years + ".";
}

function cmapMore() {
  var m = cmap.measure, box = document.getElementById("cmap-more-box"), text = "";
  if (cmap.open === "about") {
    var more = [];
    if (m.countywide) m.series.forEach(function (line) { if (line.what) more.push(line.name + ": " + line.what + "."); });
    else if (m.note) more.push(m.note);
    if (m.method) more.push(m.method);
    if (!m.countywide) more.push("Map outlines: " + cmap.kinds[cmap.kind].credit + ".");
    text = more.join(" ");
  } else if (cmap.open === "cite") {
    var today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    text = CMAP_CITATION.replace("{view}", cmapViewWords()).replace("{source}", m.source.replace(/\.$/, "")).replace("{date}", today).replace("{link}", cmapAddress());
  }
  box.hidden = !text;
  box.classList.toggle("citing", cmap.open === "cite");
  document.getElementById("cmap-more-name").textContent = cmap.open === "cite" ? CMAP_WORDS.cite : CMAP_WORDS.about;
  document.getElementById("cmap-more-text").textContent = text;
}

function cmapProject() {
  var squeeze = Math.cos(41.13 * Math.PI / 180), minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  cmapEachPoint(cmap.outlines.features, function (c) {
    var x = c[0] * squeeze, y = -c[1];
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  });
  var scale = CMAP_WIDTH / (maxX - minX);
  cmap.height = (maxY - minY) * scale;
  cmap.at = function (c) { return [(c[0] * squeeze - minX) * scale, (-c[1] - minY) * scale]; };
}
function cmapRings(geometry) { return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates; }
function cmapEachPoint(features, fn) {
  features.forEach(function (f) { cmapRings(f.geometry).forEach(function (polygon) { polygon.forEach(function (ring) { ring.forEach(fn); }); }); });
}
function cmapPath(geometry) {
  return cmapRings(geometry).map(function (polygon) {
    return polygon.map(function (ring) {
      return "M" + ring.map(function (c) { var p = cmap.at(c); return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z";
    }).join("");
  }).join("");
}
function cmapMiddle(geometries) {
  var best = null, bestArea = 0;
  geometries.forEach(function (geometry) {
    cmapRings(geometry).forEach(function (polygon) {
      var ring = polygon[0].map(cmap.at), area = 0, cx = 0, cy = 0;
      for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        var cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
        area += cross; cx += (ring[j][0] + ring[i][0]) * cross; cy += (ring[j][1] + ring[i][1]) * cross;
      }
      if (Math.abs(area) > bestArea) { bestArea = Math.abs(area); best = [cx / (3 * area), cy / (3 * area)]; }
    });
  });
  return best;
}
function cmapFeatures(kind) {
  var layer = cmap.kinds[kind].outlines;
  return layer === "municipal" ? cmap.outlines.features : cmap.outlines.layers[layer].features;
}
function cmapKeyOf(feature, kind) {
  var k = cmap.kinds[kind], p = feature.properties;
  return p[k.key] || (k.or_key ? p[k.or_key] : "") || "";
}
function cmapColor(value, pale) {
  var steps = cmapVariant().steps, step = 0;
  while (step < steps.length && value >= steps[step]) step++;
  return cmapStepColor(step, pale);
}
function cmapStepColor(step, pale) {
  var steps = cmapVariant().steps;
  if (!cmap.measure.two_sided) return (pale ? cmap.paleColors : cmap.colors)[cmapColorIndex(step, steps.length + 1)];
  var zero = steps.indexOf(0), arm = cmap.twoSided.length / 2;
  var at = step <= zero ? arm - 1 - (zero - step) : arm + (step - zero - 1);
  return (pale ? cmap.paleTwoSided : cmap.twoSided)[Math.max(0, Math.min(cmap.twoSided.length - 1, at))];
}
function cmapColorIndex(step, count) {
  var last = cmap.colors.length - 1;
  return count <= 1 ? Math.round(last / 2) : Math.round(step * last / (count - 1));
}

function cmapMap() {
  var box = document.getElementById("cmap-map"), trend = cmapIsTrend();
  var kind = trend ? (cmap.kind || "municipal") : cmap.kind;
  if (cmap.drawnLayer !== kind) {
    var county = cmapPath(cmap.outlines.county), shapes = "";
    cmap.shapes = {};
    cmapFeatures(kind).forEach(function (f) {
      var key = cmapKeyOf(f, kind), d = cmapPath(f.geometry);
      if (!key || !cmapHas(cmapPlaces(kind), key)) { shapes += '<path class="cmap-shape none" d="' + d + '"></path>'; return; }
      (cmap.shapes[key] = cmap.shapes[key] || { d: "", geometries: [] }).d += d;
      cmap.shapes[key].geometries.push(f.geometry);
    });
    Object.keys(cmap.shapes).forEach(function (key) {
      shapes += '<path class="cmap-shape" data-place="' + plainText(key) + '" d="' + cmap.shapes[key].d + '"></path>';
    });
    box.innerHTML = '<svg role="img"><path class="cmap-ground" d="' + county + '"></path><g>' + shapes + '</g><g id="cmap-outlines"></g></svg>' +
                    '<div class="cmap-labels" id="cmap-labels" aria-hidden="true"></div>';
    cmap.drawnLayer = kind;
  }
  var picked = cmapPicked(), fade = picked.length > 0, svg = box.querySelector("svg");
  box.classList.toggle("plain", trend);
  box.classList.toggle("faded", fade);
  svg.setAttribute("viewBox", cmapView());
  svg.setAttribute("aria-label", trend ? CMAP_WORDS.plainMap
    : "Map of Westchester County by " + cmap.kinds[kind].one + ". The same numbers are in the table that follows the chart.");
  Array.prototype.forEach.call(box.querySelectorAll(".cmap-shape[data-place]"), function (shape) {
    if (trend) { shape.style.fill = ""; shape.classList.remove("none", "picked"); shape.tip = null; return; }
    var key = shape.getAttribute("data-place"), entry = cmapEntry(key), value = cmapValue(entry), slot = picked.indexOf(key) >= 0 ? cmapSlot(key) : -1;
    shape.style.fill = slot >= 0 ? cmap.hues.places[slot] : value === null ? "" : cmapColor(value, fade);
    shape.classList.toggle("none", value === null && slot < 0);
    shape.classList.toggle("picked", slot >= 0);
    shape.tip = cmapAbout(key);
  });
}
function cmapView() {
  var whole = [-3, -3, CMAP_WIDTH + 6, cmap.height + 6];
  if (cmap.zoomed && !cmapIsTrend()) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    cmapPicked().forEach(function (key) {
      if (!cmap.shapes[key]) return;
      cmapEachPoint(cmap.shapes[key].geometries.map(function (g) { return { geometry: g }; }), function (c) {
        var p = cmap.at(c);
        if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
      });
    });
    if (x1 > x0) {
      var w = Math.max((x1 - x0) * 1.7, CMAP_WIDTH * CMAP_ZOOM_LEAST), h = Math.max((y1 - y0) * 1.7, CMAP_WIDTH * CMAP_ZOOM_LEAST);
      whole = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
    }
  }
  return whole.map(function (n) { return n.toFixed(1); }).join(" ");
}

function cmapMarks() {
  var box = document.getElementById("cmap-map"), svg = box.querySelector("svg"), layer = document.getElementById("cmap-labels");
  if (!svg || !layer) return;
  var picked = cmapPicked().filter(function (key) { return cmap.shapes[key]; }), outlines = "";
  picked.forEach(function (key) {
    outlines += '<path class="cmap-outline halo" d="' + cmap.shapes[key].d + '"></path><path class="cmap-outline" d="' + cmap.shapes[key].d + '"></path>';
  });
  document.getElementById("cmap-outlines").innerHTML = outlines;
  layer.innerHTML = "";
  var ctm = svg.getScreenCTM();
  if (!picked.length || !box.offsetWidth || !ctm) return;
  var frame = box.getBoundingClientRect(), back = ctm.inverse(), ground = svg.querySelector(".cmap-ground"), W = frame.width, H = frame.height;
  function onScreen(c) { var p = svg.createSVGPoint(); p.x = c[0]; p.y = c[1]; p = p.matrixTransform(ctm); return [p.x - frame.left, p.y - frame.top]; }
  function within(shape, x, y) { var p = svg.createSVGPoint(); p.x = x + frame.left; p.y = y + frame.top; return shape.isPointInFill(p.matrixTransform(back)); }
  function touch(a, b, room) { return a.x < b.x + b.w + room && b.x < a.x + a.w + room && a.y < b.y + b.h + room && b.y < a.y + a.h + room; }
  var key = document.getElementById("cmap-legend").getBoundingClientRect();
  var taken = [{ x: key.left - frame.left, y: key.top - frame.top, w: key.width, h: key.height }];
  var places = picked.map(function (id) {
    var shape = box.querySelector('.cmap-shape[data-place="' + id + '"]'), r = shape.getBoundingClientRect(), c = onScreen(cmapMiddle(cmap.shapes[id].geometries));
    return { id: id, shape: shape, x: r.left - frame.left, y: r.top - frame.top, w: r.width, h: r.height, cx: c[0], cy: c[1] };
  });
  var leaders = "";
  places.forEach(function (place) {
    var slot = cmapSlot(place.id), entry = cmapEntry(place.id), tag = cmapTag(place.id), label = document.createElement("div");
    label.className = "cmap-label s" + slot;
    label.innerHTML = "<b>" + plainText(cmapShortName(place.id)) + "</b><span>" + cmapShort(entry) +
                      (tag ? " <small>" + tag + "</small>" : "") + "</span>";
    layer.appendChild(label);
    var w = label.offsetWidth, h = label.offsetHeight, spot = { x: place.cx - w / 2, y: place.cy - h / 2, w: w, h: h };
    var inside = !taken.some(function (t) { return touch(spot, t, 0); }) &&
      [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]].every(function (f) { return within(place.shape, spot.x - 3 + f[0] * (w + 6), spot.y - 2 + f[1] * (h + 4)); });
    if (inside) label.classList.add("inside");
    else {
      var gap = 9, midX = place.x + place.w / 2 - w / 2, midY = place.y + place.h / 2 - h / 2, best = null;
      [[place.x + place.w + gap, midY], [place.x - gap - w, midY], [midX, place.y + place.h + gap], [midX, place.y - gap - h],
       [place.x + place.w + gap, place.y - h / 2], [place.x + place.w + gap, place.y + place.h - h / 2],
       [place.x - gap - w, place.y - h / 2], [place.x - gap - w, place.y + place.h - h / 2]].forEach(function (at, order) {
        var x = Math.max(2, Math.min(W - w - 2, at[0])), y = Math.max(2, Math.min(H - h - 2, at[1])), here = { x: x, y: y, w: w, h: h };
        var score = order + (x !== at[0] || y !== at[1] ? 60 : 0);
        taken.forEach(function (t) { if (touch(here, t, 3)) score += 500; });
        places.forEach(function (other) { if (touch(here, other, other === place ? -2 : 2)) score += other === place ? 150 : 250; });
        [[0.5, 0.5], [0.08, 0.2], [0.92, 0.2], [0.08, 0.8], [0.92, 0.8]].forEach(function (f) { if (within(ground, x + f[0] * w, y + f[1] * h)) score += 8; });
        if (!best || score < best.score) best = { x: x, y: y, w: w, h: h, score: score };
      });
      spot = best;
      var fromX = Math.max(spot.x, Math.min(spot.x + w, place.cx)), fromY = Math.max(spot.y, Math.min(spot.y + h, place.cy));
      var far = Math.sqrt(Math.pow(place.cx - fromX, 2) + Math.pow(place.cy - fromY, 2)), toX = place.cx, toY = place.cy;
      for (var walked = 0; walked < far; walked += 2) {
        var px = fromX + (place.cx - fromX) * walked / far, py = fromY + (place.cy - fromY) * walked / far;
        if (within(place.shape, px, py)) { var deep = Math.min(far, walked + CMAP_LEADER_IN); toX = fromX + (place.cx - fromX) * deep / far; toY = fromY + (place.cy - fromY) * deep / far; break; }
      }
      var path = "M" + fromX.toFixed(1) + " " + fromY.toFixed(1) + "L" + toX.toFixed(1) + " " + toY.toFixed(1);
      leaders += '<path class="halo" d="' + path + '"></path><path d="' + path + '"></path><circle cx="' + toX.toFixed(1) + '" cy="' + toY.toFixed(1) + '" r="2.2"></circle>';
    }
    label.style.left = Math.round(spot.x) + "px";
    label.style.top = Math.round(spot.y) + "px";
    taken.push(spot);
  });
  if (leaders) layer.insertAdjacentHTML("afterbegin", '<svg class="cmap-leaders" width="' + Math.round(W) + '" height="' + Math.round(H) + '">' + leaders + "</svg>");
}

function cmapLegend() {
  var legend = document.getElementById("cmap-legend");
  if (cmapIsTrend()) { legend.innerHTML = '<p class="cmap-legend-plain">' + CMAP_WORDS.plainMap + "</p>"; return; }
  var steps = cmapVariant().steps, html = "", m = cmap.measure, pale = cmapPicked().length > 0;
  function step(value) { return m.unit === "$" ? (value >= 10000 ? compactDollars(value) : "$" + value.toLocaleString("en-US")) : (m.two_sided && value > 0 ? "+" : "") + value.toLocaleString("en-US").replace("-", "−") + (m.unit === "%" ? "%" : ""); }
  for (var i = 0; i <= steps.length; i++) {
    var label = !steps.length ? "Every place" : i === 0 ? "Under " + step(steps[0]) : i === steps.length ? step(steps[i - 1]) + " or more" : step(steps[i - 1]) + " to " + step(steps[i]);
    html += '<span class="cmap-key"><i style="background:' + cmapStepColor(i, pale) + '"></i>' + label + "</span>";
  }
  var none = Object.keys(cmapPlaces()).some(function (key) { return cmapValue(cmapEntry(key)) === null; }) ||
             !!document.querySelector("#cmap-map .cmap-shape.none:not([data-place])");
  if (none) html += '<span class="cmap-key"><i class="none"></i>No number</span>';
  legend.innerHTML = (m.per ? '<span class="cmap-key-per">' + plainText(capitalize(m.per)) + "</span>" : "") + html;
}

function cmapLines() {
  var m = cmap.measure, lines = [];
  if (m.countywide) {
    var own = CMAP_LINE_COLORS[m.id] || {}, alone = m.series.length === 1, lit = cmapHasRanges() && !!cmap.choice;
    m.series.forEach(function (line, i) {
      var color = own[line.id] ? WCA.cssVar(own[line.id]) : alone ? cmap.hues.county : cmap.hues.places[i % cmap.hues.places.length], quiet = lit && line.id !== cmap.choice;
      lines.push({ id: line.id, name: line.name, short: line.name, color: quiet ? cmapPale(color, CMAP_QUIET) : color,
                   values: line.values, low: line.low, high: line.high, what: line.what, on: lit && !quiet, quiet: quiet });
    });
    return lines;
  }
  cmapPicked().forEach(function (key) {
    lines.push({ id: key, name: cmapPlaces()[key].name, short: cmapShortName(key), color: cmap.hues.places[cmapSlot(key)], place: true });
  });
  if (m.county[cmap.choice]) lines.push({ id: "county", name: "Westchester", short: "Westchester", color: cmap.hues.county });
  if (m.state[cmap.choice]) lines.push({ id: "state", name: m.state_name, short: m.state_name, color: cmap.hues.state, dash: true });
  return lines;
}

function cmapLead() {
  var m = cmap.measure, box = document.getElementById("cmap-lead"), fine = [], html;
  function head(words) { return '<p class="cmap-lead-name">' + words + "</p>"; }
  if (m.countywide) {
    var lines = cmapLines(), span = cmapYearSpan(), one = lines.length === 1 ? lines[0] : lines.filter(function (line) { return line.on; })[0];
    var value = one ? one.values[cmap.year] : null;
    if (one && value !== null && value !== undefined) {
      html = head("Westchester County · " + (lines.length > 1 ? plainText(one.name) + " · " : "") + cmapKeep(cmapYearName())) +
             '<p class="cmap-lead-line"><b>' + cmapNumber(value) + "</b> " + plainText(m.sentence) + "</p>";
      if (one.low && one.low[cmap.year] !== null && one.low[cmap.year] !== undefined) fine.push(cmapRangeWords([one.low[cmap.year], one.high[cmap.year]]));
    } else {
      html = head("Westchester County · " + cmapKeep(cmapYearName(span[0])) + " to " + cmapKeep(cmapYearName(span[1]))) + '<p class="cmap-lead-line plain">' + plainText(m.title) + "</p>";
    }
  } else {
    var county = cmapEntry("county"), state = cmapEntry("state"), variant = cmapVariant(), n = cmapField(county, "n"), d = cmapField(county, "d");
    html = head("Westchester County · " + cmapKeep(cmapYearName()));
    if (m.county[cmap.choice] && cmapValue(county) !== null) {
      html += '<p class="cmap-lead-line"><b data-ref="county">' + cmapShort(county) + "</b> " + plainText(variant.sentence) + "</p>";
      fine = fine.concat(cmapCounts(county, variant), cmapDetails(county).map(plainText));
    } else {
      html += '<p class="cmap-lead-line plain">' + plainText(variant.title) + "</p>";
      fine.push(CMAP_WORDS.noCounty);
    }
    if (m.state[cmap.choice] && cmapValue(state) !== null) fine.push('<span data-ref="state">' + plainText(m.state_name) + ": <b>" + cmapShort(state) + "</b></span>");
  }
  box.innerHTML = html + (fine.length ? '<p class="cmap-lead-fine">' + fine.join(" · ") + "</p>" : "");
  if (!m.countywide) Array.prototype.forEach.call(box.querySelectorAll("[data-ref]"), function (ref) { ref.tip = cmapAbout(ref.getAttribute("data-ref")); });
}

function cmapChart() {
  var canvas = document.getElementById("cmap-chart"), box = document.getElementById("cmap-chart-box"), key = document.getElementById("cmap-chart-key");
  var made = cmap.view === "places" ? cmapPlacesChart() : cmap.view === "groups" ? cmapGroupsChart() : cmapTimeChart();
  var empty = box.querySelector(".cmap-empty");
  if (empty) empty.remove();
  cmapGroupsBack(box);
  WCA.tooltip.hide();
  canvas.hidden = !made;
  key.hidden = !made || !made.key;
  if (made && made.key) cmapGroupsKey(key, made.key);
  if (!made) {
    if (cmap.chart) { cmap.chart.destroy(); cmap.chart = null; }
    box.insertAdjacentHTML("beforeend", '<p class="cmap-empty">' + CMAP_WORDS.noChart + "</p>");
    return;
  }
  if (cmap.chart && cmap.chartView === cmapChartKind()) {
    cmap.chart.data = made.chart.data;
    cmap.chart.options = made.chart.options;
    moveChart(cmap.chart, CMAP_MOVE_MS);
  } else {
    if (cmap.chart) cmap.chart.destroy();
    var off = Chart.defaults.animation;
    if (!STILL) { Chart.defaults.animation = ANIMATION_SETTINGS; made.chart.options.animation = { duration: CMAP_MOVE_MS, easing: "easeOutQuart" }; }
    try { cmap.chart = new Chart(canvas, made.chart); } finally { Chart.defaults.animation = off; }
  }
  cmap.chartView = cmapChartKind();
  cmap.chartRows = made.rows || null;
  cmap.chartFocus = made.focus || null;
  describe(canvas, made.words);
}
function cmapSettle(chart) {
  clearTimeout(cmap.settling);
  cmap.settling = setTimeout(function () {
    if (cmap.chart !== chart) return;
    chart.stop();
    chart.update("none");
  }, CMAP_MOVE_MS + 80);
}
function cmapTick(value) {
  var m = cmap.measure;
  if (m.two_sided) return (value > 0 ? "+" : value < 0 ? "−" : "") + Math.abs(value) + (m.unit === "%" ? "%" : "");
  return m.unit === "$" ? compactDollars(value) : m.unit === "%" ? value + "%" : compactCount(value);
}
function cmapPale(color, share) {
  var c = color.replace("#", ""), parts = [0, 2, 4].map(function (i) { return parseInt(c.substr(i, 2), 16); });
  return "#" + parts.map(function (v) { var mixed = Math.round(v + (255 - v) * share).toString(16); return mixed.length < 2 ? "0" + mixed : mixed; }).join("");
}
function cmapAxisTitle(words) {
  return { display: true, text: words, color: WCA.colors.fine, font: { size: 11.5, weight: "500" }, padding: { top: 4, bottom: 2 } };
}
function cmapBarTip(context, about) {
  var tip = context.tooltip;
  if (!tip || tip.opacity === 0 || !tip.dataPoints || !tip.dataPoints.length) { WCA.tooltip.hide(); return; }
  var at = context.chart.canvas.getBoundingClientRect();
  WCA.tooltip.show(about(tip.dataPoints[0]), at.left + tip.caretX, at.top + tip.caretY);
}

function cmapTimeChart() {
  var m = cmap.measure, lines = cmapLines(), sets = [], from = Infinity, to = -1;
  lines.forEach(function (line) {
    var series = m.countywide ? line.values : (line.id === "county" || line.id === "state" ? m[line.id][cmap.choice] : cmapSeries(cmap.choice, cmap.kind, line.id)) || [];
    var entries = m.countywide ? null : series.map(cmapKnown);
    var values = m.countywide ? series.slice() : entries.map(cmapValue);
    values.forEach(function (value, i) { if (value !== null && value !== undefined) { from = Math.min(from, i); to = Math.max(to, i); } });
    if (values.filter(function (v) { return v !== null && v !== undefined; }).length < 1) return;
    sets.push({ label: line.name, short: line.short, data: values, entries: entries, low: line.low, high: line.high, featured: !!line.on,
                borderColor: line.color, backgroundColor: line.color, hue: line.color, borderDash: line.dash ? [6, 4] : [],
                borderWidth: line.on ? 3.5 : line.quiet || line.dash ? 2 : line.place || m.countywide || !cmapPicked().length ? 3 : 2.5,
                pointStyle: "circle", spanGaps: true, tension: 0 });
  });
  if (!sets.length || to < 0) return null;
  var top = 0, several = sets.length > 1;
  sets.forEach(function (set) {
    set.data = set.data.slice(from, to + 1).map(function (v) { return v === undefined ? null : v; });
    if (set.entries) set.entries = set.entries.slice(from, to + 1);
    if (set.low) { set.low = set.low.slice(from, to + 1); set.high = set.high.slice(from, to + 1); }
    cmapLineStyle(set, cmap.year - from);
    set.data.concat(set.featured && set.high ? set.high : []).forEach(function (v) { if (v !== null && v > top) top = v; });
    var last = null;
    set.data.forEach(function (v) { if (v !== null) last = v; });
    set.endName = !several ? [] : [].concat(cmapWrap(set.short, CMAP_NAME_LETTERS)).concat(m.countywide ? [cmapNumber(last)] : []);
  });
  var years = [];
  for (var i = from; i <= to; i++) years.push(cmapYearShort(i));
  var room = several ? Math.min(CMAP_NAME_ROOM, Math.max.apply(null, sets.map(function (set) { return Math.max.apply(null, set.endName.map(function (n) { return textWidth(n, "600 12px"); })); })) + 20) : 16;
  var fromZero = m.unit === "%" || m.unit === "rate", at = cmap.year - from;
  return {
    words: "Line chart: " + (m.countywide ? m.title : cmapVariant().title) + " over time. The same numbers are in the table that follows.",
    chart: {
      type: "line",
      data: { labels: years, datasets: sets },
      options: {
        layout: { padding: { top: 10, right: room } },
        onResize: cmapSettle,
        interaction: { mode: "index", intersect: false },
        scales: {
          x: { grid: { display: false }, title: cmapAxisTitle(cmapYearsAre()),
               ticks: { autoSkip: false, maxRotation: 0, callback: yearTicks(1),
                        font: function (context) { return { size: 12, weight: !m.countywide && context.index === at ? "700" : "400" }; },
                        color: function (context) { return !m.countywide && context.index === at ? WCA.colors.ink : WCA.colors.fine; } } },
          y: { beginAtZero: fromZero, suggestedMax: fromZero ? niceCeiling(top) : undefined, grace: fromZero ? 0 : "8%", title: cmapAxisTitle(cmapAxisWords()),
               ticks: { maxTicksLimit: 6, font: { size: 12 }, callback: cmapTick } },
        },
        plugins: {
          cmapEndNames: { on: several },
          tooltip: { external: function (context) { cmapTimeTip(context, from); } },
        },
      },
      plugins: [cmapBand, cmapEndNames],
    },
  };
}
function cmapTimeTip(context, from) {
  var tip = context.tooltip;
  if (!tip || tip.opacity === 0 || !tip.dataPoints || !tip.dataPoints.length) { WCA.tooltip.hide(); return; }
  var i = tip.dataPoints[0].dataIndex, rows = "", ranges = false;
  context.chart.data.datasets.forEach(function (set) {
    var entry = set.entries ? set.entries[i] : null, value = set.data[i];
    if ((value === null || value === undefined) && cmapFlag(entry) !== CMAP_FLAGS.tooFew && cmapFlag(entry) !== CMAP_FLAGS.tooWide) return;
    var range = entry ? cmapRange(entry) : (set.low && set.low[i] !== null && set.low[i] !== undefined ? [set.low[i], set.high[i]] : null);
    if (range) ranges = true;
    rows += '<tr><th><i style="background:' + set.borderColor + '"></i>' + plainText(set.label) + "</th><td>" + (entry ? cmapShort(entry) : cmapNumber(value)) + "</td>" +
            '<td class="range">' + (range ? cmapNumber(range[0]) + " to " + cmapNumber(range[1]) : "") + "</td></tr>";
  });
  var at = context.chart.canvas.getBoundingClientRect();
  WCA.tooltip.show('<table class="cmap-tip"><caption>' + plainText(cmapYearName(from + i)) + "</caption>" +
                   (ranges ? '<thead><tr><td></td><td></td><td class="range">likely range</td></tr></thead>' : "") + "<tbody>" + rows + "</tbody></table>",
                   at.left + tip.caretX, at.top + tip.caretY);
}

function cmapLineStyle(set, at) {
  var open = (set.entries || []).map(function (entry) { return cmapFlag(entry) === CMAP_FLAGS.atLeast; });
  var known = set.data.map(function (v) { return v !== null && v !== undefined; });
  function alone(i) { return known[i] && !known[i - 1] && !known[i + 1] && known.filter(Boolean).length === 1; }
  function gap(part) { return part.p0.skip || part.p1.skip; }
  function loose(part) { return open[part.p0DataIndex] || open[part.p1DataIndex]; }
  set.pointRadius = set.data.map(function (v, i) { return !known[i] ? 0 : open[i] ? 4 : i === at ? 4.5 : alone(i) ? 4 : 0; });
  set.pointHoverRadius = set.data.map(function (v, i) { return known[i] ? 5.5 : 0; });
  set.pointBackgroundColor = set.data.map(function (v, i) { return open[i] ? SURFACE : set.hue; });
  set.pointBorderColor = set.data.map(function (v, i) { return open[i] ? set.hue : SURFACE; });
  set.pointBorderWidth = set.data.map(function (v, i) { return open[i] ? 2 : 1.5; });
  set.segment = {
    borderColor: function (part) { return gap(part) ? GRID : undefined; },
    borderDash: function (part) { return gap(part) ? [0.1, 8] : loose(part) ? [2, 5] : undefined; },
    borderCapStyle: function (part) { return gap(part) ? "round" : undefined; },
  };
}
var cmapBand = {
  id: "cmapBand",
  beforeDatasetsDraw: function (chart) {
    var ctx = chart.ctx, x = chart.scales.x, y = chart.scales.y;
    chart.data.datasets.forEach(function (set) {
      if (!set.featured || !set.low) return;
      ctx.save();
      ctx.fillStyle = cmapPale(set.borderColor, 0.84);
      var run = [];
      function fill() {
        if (run.length > 1) {
          ctx.beginPath();
          run.forEach(function (i, k) { var px = x.getPixelForValue(i), py = y.getPixelForValue(set.high[i]); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
          run.slice().reverse().forEach(function (i) { ctx.lineTo(x.getPixelForValue(i), y.getPixelForValue(set.low[i])); });
          ctx.closePath(); ctx.fill();
        }
        run = [];
      }
      set.data.forEach(function (value, i) {
        if (value === null || set.low[i] === null || set.low[i] === undefined) fill(); else run.push(i);
      });
      fill();
      ctx.restore();
    });
  },
};
var cmapEndNames = {
  id: "cmapEndNames",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.on) return;
    var ctx = chart.ctx, area = chart.chartArea, items = [], early = [], step = 14;
    chart.data.datasets.forEach(function (set, d) {
      var points = chart.getDatasetMeta(d).data, last = -1;
      set.data.forEach(function (v, i) { if (v !== null && v !== undefined) last = i; });
      if (last < 0 || !set.endName.length) return;
      var item = { y: points[last].y, at: points[last].y, lines: set.endName, h: set.endName.length * step, color: set.borderColor };
      if (last < set.data.length - 1) early.push({ x: points[last].x, y: points[last].y, text: set.endName[0] + (set.endName.length > 1 ? " " + set.endName.slice(1).join(" ") : "") });
      else items.push(item);
    });
    items.sort(function (a, b) { return a.y - b.y; });
    for (var pass = 0; pass < 14; pass++) {
      for (var i = 1; i < items.length; i++) {
        var short = (items[i - 1].h + items[i].h) / 2 + 4 - (items[i].y - items[i - 1].y);
        if (short > 0) { items[i - 1].y -= short / 2; items[i].y += short / 2; }
      }
    }
    var edge = area.top;
    items.forEach(function (item) { item.y = Math.max(item.y, edge + item.h / 2); edge = item.y + item.h / 2 + 4; });
    edge = area.bottom + 4;
    for (var k = items.length - 1; k >= 0; k--) { items[k].y = Math.min(items[k].y, edge - items[k].h / 2); edge = items[k].y - items[k].h / 2 - 4; }
    ctx.save();
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    ctx.font = "600 12px " + WCA.font; ctx.fillStyle = WCA.colors.ink;
    early.forEach(function (item) { ctx.fillText(item.text, item.x + 9, Math.max(area.top + 8, item.y - 9)); });
    items.forEach(function (item) {
      var first = item.y - item.h / 2 + step / 2;
      if (Math.abs(item.y - item.at) > 5) {
        ctx.strokeStyle = item.color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(area.right + 6, item.at); ctx.lineTo(area.right + 13, item.y); ctx.stroke();
      }
      ctx.fillStyle = WCA.colors.ink;
      item.lines.forEach(function (text, n) {
        ctx.font = (n === item.lines.length - 1 && item.lines.length > 1 && /\d/.test(text) ? "700" : "600") + " 12px " + WCA.font;
        ctx.fillText(text, area.right + 16, first + n * step);
      });
    });
    ctx.restore();
  },
};

function cmapPlacesChart() {
  var m = cmap.measure, rows = [], picked = cmapPicked(), fade = picked.length > 0, kind = cmap.kinds[cmap.kind];
  Object.keys(cmapPlaces()).forEach(function (key) {
    var entry = cmapEntry(key), on = picked.indexOf(key) >= 0;
    if (cmapValue(entry) !== null) rows.push({ key: key, name: cmapPlaces()[key].name, short: cmapShortName(key), entry: entry, value: entry[0], named: on,
                                               color: on ? cmap.hues.places[cmapSlot(key)] : cmapColor(entry[0], fade) });
  });
  if (!rows.length) return null;
  var count = rows.length;
  rows.sort(function (a, b) { return a.value - b.value || a.name.localeCompare(b.name); });
  if (picked.length <= CMAP_ENDS_UP_TO && count > 2) {
    if (rows[0].value !== rows[1].value && !rows[0].named) { rows[0].named = true; rows[0].end = true; }
    if (rows[count - 1].value !== rows[count - 2].value && !rows[count - 1].named) { rows[count - 1].named = true; rows[count - 1].end = true; }
  }
  ["county", "state"].forEach(function (who) {
    var entry = cmapEntry(who);
    if (m[who][cmap.choice] && cmapValue(entry) !== null) rows.push({ key: who, name: who === "county" ? "Westchester" : m.state_name, short: who === "county" ? "Westchester" : m.state_name,
                                                                      entry: entry, value: entry[0], named: true, ref: true, color: cmap.hues[who] });
  });
  rows.sort(function (a, b) { return a.value - b.value || (a.ref ? 1 : 0) - (b.ref ? 1 : 0) || a.name.localeCompare(b.name); });
  return {
    words: "Bar chart: " + cmapVariant().title + ", " + cmapYearName() + ", every " + kind.one + " from lowest to highest, with Westchester and New York State. The same numbers are in the table that follows.",
    chart: {
      type: "bar",
      data: { labels: rows.map(function (r) { return r.name; }),
              datasets: [{ data: rows.map(function (r) { return r.value; }), rows: rows, backgroundColor: rows.map(function (r) { return r.color; }),
                           borderRadius: 2, categoryPercentage: 1, barPercentage: 0.8 }] },
      options: {
        layout: { padding: { top: 8 + CMAP_BAR_NAME_PX * 2, right: 6 } },
        onResize: cmapSettle,
        onClick: function (event, hit) { if (hit.length && !rows[hit[0].index].ref) cmapPick(rows[hit[0].index].key); },
        onHover: function (event, hit) { event.native.target.style.cursor = hit.length && !rows[hit[0].index].ref ? "pointer" : ""; },
        scales: {
          x: { grid: { display: false }, ticks: { display: false }, title: cmapAxisTitle(count + " " + kind.many + ", lowest to highest") },
          y: { beginAtZero: true, max: m.bars_stop_at_scale ? cmapVariant().scale : undefined, title: cmapAxisTitle(cmapAxisWords()), ticks: { maxTicksLimit: 6, font: { size: 12 }, callback: cmapTick } },
        },
        plugins: {
          cmapBarNames: { on: true },
          tooltip: { external: function (context) { cmapBarTip(context, function (point) { return cmapAbout(rows[point.dataIndex].key); }); } },
        },
      },
      plugins: [cmapBarNames],
    },
  };
}
var cmapBarNames = {
  id: "cmapBarNames",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.on) return;
    var set = chart.data.datasets[0], bars = chart.getDatasetMeta(0).data, ctx = chart.ctx, area = chart.chartArea, placed = [], tall = CMAP_BAR_NAME_PX - 2;
    ctx.save();
    set.rows.forEach(function (row, i) {
      if (!row.named) return;
      ctx.font = (row.end ? "400" : "600") + " 12px " + WCA.font;
      var width = ctx.measureText(row.short).width, right = Math.min(area.right, bars[i].x + bars[i].width / 2), left = right - width;
      if (left < area.left) { left = area.left; right = left + width; }
      var foot = Math.max(area.top, Math.min(bars[i].y, bars[i].base));
      bars.forEach(function (bar) { var top = Math.max(area.top, Math.min(bar.y, bar.base)); if (bar.x + bar.width / 2 > left && bar.x - bar.width / 2 < right && top < foot) foot = top; });
      var spot = { row: row, x: bars[i].x, y: Math.max(area.top, Math.min(bars[i].y, bars[i].base)), left: left, right: right, bottom: foot - 5, top: foot - 5 - tall };
      for (var tries = 0; tries < 8; tries++) {
        var hit = placed.filter(function (other) { return spot.left < other.right + 6 && other.left < spot.right + 6 && spot.top < other.bottom + 2 && other.top < spot.bottom + 2; })[0];
        if (!hit) break;
        spot.bottom = hit.top - 3;
        spot.top = spot.bottom - tall;
      }
      if (spot.top < 1) { spot.top = 1; spot.bottom = 1 + tall; }
      placed.push(spot);
    });
    placed.forEach(function (spot) {
      if (spot.bottom < spot.y - 9) {
        ctx.strokeStyle = spot.row.end ? WCA.colors.muted : spot.row.color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(spot.x, spot.y - 2); ctx.lineTo(spot.x, spot.bottom + 2); ctx.stroke();
      }
    });
    placed.forEach(function (spot) {
      ctx.fillStyle = SURFACE;
      ctx.fillRect(spot.left - 3, spot.top, spot.right - spot.left + 6, tall + 1);
      ctx.font = (spot.row.end ? "400" : "600") + " 12px " + WCA.font;
      ctx.fillStyle = spot.row.end ? WCA.colors.fine : WCA.colors.ink; ctx.textBaseline = "bottom"; ctx.textAlign = "left";
      ctx.fillText(spot.row.short, spot.left, spot.bottom + 1);
    });
    ctx.restore();
  },
};

function cmapGroups() {
  var m = cmap.measure;
  if (m.countywide || !m.controls.length) return [];
  var variant = cmapVariant(), base = variant.at.slice(), sections = [];
  function at(where) { return m.variants.filter(function (v) { return v.at.join() === where.join(); })[0]; }
  m.controls.forEach(function (control, c) {
    if (!control.by) return;
    control.options.forEach(function (option, i) { if (option.all) base[c] = i; });
  });
  var everyone = at(base);
  if (!everyone) return [];
  m.controls.forEach(function (control, c) {
    if (!control.by) return;
    var sets = {}, order = [];
    control.options.forEach(function (option, i) {
      if (option.all) return;
      var where = base.slice();
      where[c] = i;
      var found = at(where);
      if (!found) return;
      var title = option.set || capitalize(control.by);
      if (!sets[title]) { sets[title] = []; order.push(title); }
      sets[title].push({ id: found.id, name: option.name, at: c + "-" + i });
    });
    order.forEach(function (title) { sections.push({ title: title, items: sets[title] }); });
  });
  if (!sections.length) return [];
  return [{ title: "", items: [{ id: everyone.id, name: "All", at: "all" }] }].concat(sections);
}
function cmapGroupsChart() {
  var m = cmap.measure, items = [], focus = cmapFocus();
  cmapGroups().forEach(function (section) {
    if (section.title) items.push({ head: section.title });
    section.items.forEach(function (item) { items.push(item); });
  });
  var sets = [];
  cmapLines().forEach(function (line) {
    var entries = items.map(function (item) { return item.head ? null : cmapEntry(line.id, item.id); });
    if (!entries.some(function (entry) { return cmapValue(entry) !== null; })) return;
    sets.push({ label: line.name, short: line.short, who: line.id, place: !!line.place, data: entries.map(cmapValue), entries: entries, backgroundColor: line.color,
                borderRadius: 2, categoryPercentage: CMAP_GROUP_SHARE, barPercentage: 0.95, skipNull: true, maxBarThickness: cmapPairBar });
  });
  if (!sets.length) return null;
  var on = cmapGroupsOn(sets), top = 0;
  sets.forEach(function (set) {
    set.hidden = !on.shown[set.who];
    set.data.forEach(function (value) { if (value !== null && value > top) top = value; });
  });
  if (focus) {
    var at = -1;
    items.forEach(function (item, i) { if (item.at === focus.at) at = i; });
    items = [items[at]];
    sets.forEach(function (set) {
      set.data = [set.data[at]]; set.entries = [set.entries[at]]; set.barThickness = cmapFocusBar;
      set.skipNull = false;
      delete set.maxBarThickness;
    });
  }
  var showing = sets.filter(function (set) { return !set.hidden; }).length;
  var few = showing * items.filter(function (item) { return !item.head; }).length <= CMAP_VALUES_UP_TO;
  var narrow = (document.getElementById("cmap-chart-box").clientWidth || 500) < CMAP_NARROW_PX;
  return {
    words: "Bar chart: " + m.name + (focus ? ", " + focus.name : " by group") + ", " + cmapYearName() + ". The same numbers are in the table that follows.",
    rows: items, focus: focus,
    key: sets.length > 1 ? { live: on.places > 0, single: on.places > 1, only: on.only,
                             entries: sets.map(function (set) { return { who: set.who, name: set.short, color: set.backgroundColor, place: set.place, on: on.shown[set.who] }; }) } : null,
    chart: {
      type: "bar",
      data: { labels: items.map(function (item) { return item.head ? item.head.toUpperCase() : cmapWrap(item.name, narrow ? CMAP_GROUP_LETTERS_NARROW : CMAP_GROUP_LETTERS); }), datasets: sets },
      options: {
        indexAxis: "y",
        layout: { padding: { top: focus ? 30 : 2, right: focus ? 12 : few ? 48 : 10 } },
        onResize: cmapSettle,
        scales: {
          y: { grid: { display: false },
               ticks: { autoSkip: false, crossAlign: "far",
                        font: function (context) { return focus ? { size: 15, weight: "700" } : items[context.index] && items[context.index].head ? { size: 10.5, weight: "700" } : { size: 12, weight: "400" }; },
                        color: function (context) {
                          var item = items[context.index];
                          return item && item.head ? WCA.colors.green : !focus && cmapRowEmpty(context.chart, context.index) ? WCA.colors.muted : WCA.colors.ink;
                        } } },
          x: { beginAtZero: true, suggestedMax: top, title: cmapAxisTitle(cmapAxisWords() + ", " + cmapYearName()), ticks: { maxTicksLimit: 6, font: { size: 12 }, callback: cmapTick } },
        },
        plugins: {
          cmapBarValues: { on: !!focus || few, inside: !!focus },
          cmapGroupMarks: { rows: focus ? null : items },
          tooltip: { external: function (context) { cmapBarTip(context, function (point) {
            var set = sets[point.datasetIndex], item = items[point.dataIndex];
            return cmapAbout(set.who, item.id, set.label + " · " + item.name);
          }); } },
        },
      },
      plugins: [cmapGroupMarks, cmapBarValues],
    },
  };
}
function cmapGroupsOn(sets) {
  var places = sets.filter(function (set) { return set.place; }).map(function (set) { return set.who; });
  var only = places.length > 1 && places.indexOf(cmap.only) >= 0 ? cmap.only : null, shown = {};
  sets.forEach(function (set) { shown[set.who] = set.place ? !only || set.who === only : !places.length || !!cmap.show[set.who]; });
  return { shown: shown, places: places.length, only: only };
}
function cmapGroupsKey(box, key) {
  box.classList.toggle("live", key.live);
  if (!key.live) {
    WCA.legend(box, key.entries.map(function (entry) { return { label: plainText(entry.name), color: entry.color }; }));
    return;
  }
  box.textContent = "";
  key.entries.forEach(function (entry) {
    var el, name = plainText(entry.name);
    if (entry.place && !key.single) {
      el = document.createElement("span");
      el.className = "legend-item";
      el.innerHTML = '<span class="swatch" style="background:' + entry.color + '"></span>' + name;
    } else {
      var lone = entry.place && key.only === entry.who;
      el = document.createElement("button");
      el.type = "button";
      el.className = "cmap-key-button" + (lone ? " lone" : (entry.place ? key.only : !entry.on) ? " quiet" : "");
      el.setAttribute("data-who", entry.who);
      el.setAttribute("aria-pressed", String(entry.place ? lone : entry.on));
      el.style.setProperty("--hue", entry.color);
      el.innerHTML = '<span class="swatch" aria-hidden="true"></span>' + name;
      el.tip = (entry.place ? (lone ? CMAP_WORDS.keyEvery : CMAP_WORDS.keyOnly) : entry.on ? CMAP_WORDS.keyRemove : CMAP_WORDS.keyAdd).replace("{name}", name);
    }
    box.appendChild(el);
  });
}
function cmapGroupsSwitch() {
  var chart = cmap.chart, made = cmap.view === "groups" && !cmapIsTrend() ? cmapGroupsChart() : null;
  var now = chart ? chart.data.datasets : [], next = made ? made.chart.data.datasets : [];
  var same = made && chart && cmap.chartView === cmapChartKind() && now.length === next.length &&
             now.every(function (set, i) { return set.who === next[i].who; });
  if (!same) { cmapShow(); return; }
  var options = chart.config.options, values = made.chart.options.plugins.cmapBarValues;
  now.forEach(function (set, i) { set.hidden = next[i].hidden; });
  options.layout = made.chart.options.layout;
  options.plugins.cmapBarValues = { on: false };
  moveChart(chart, CMAP_MOVE_MS);
  clearTimeout(cmap.valuesLater);
  cmap.valuesLater = setTimeout(function () {
    if (cmap.chart !== chart || chart.config.options !== options) return;
    options.plugins.cmapBarValues = values;
    chart.update("none");
  }, STILL ? 0 : CMAP_MOVE_MS);
  if (made.key) cmapGroupsKey(document.getElementById("cmap-chart-key"), made.key);
  cmapWriteLink();
}
function cmapFocus() {
  if (!cmap.group || cmap.view !== "groups" || cmapIsTrend()) return null;
  var found = null;
  cmapGroups().forEach(function (section) { section.items.forEach(function (item) { if (item.at === cmap.group) found = item; }); });
  return found;
}
function cmapChartKind() { var focus = cmapFocus(); return focus ? "groups:" + focus.at : cmap.view; }
function cmapGroupRows() {
  var rows = 0;
  cmapGroups().forEach(function (section) { rows += section.items.length + (section.title ? 1 : 0); });
  return rows;
}
function cmapChartKey() {
  var key = document.getElementById("cmap-chart-key"), made = cmap.view === "groups" && !cmapIsTrend() ? cmapGroupsChart() : null;
  key.hidden = !made || !made.key;
  if (made && made.key) cmapGroupsKey(key, made.key);
}
function cmapFocusBar(context) {
  var chart = context.chart, area = chart.chartArea, n = 0;
  chart.data.datasets.forEach(function (set, i) { if (chart.isDatasetVisible(i)) n++; });
  if (!area || !n) return CMAP_GROUP_BAR_PX;
  return Math.max(8, Math.min(CMAP_GROUP_BAR_PX, Math.floor((area.bottom - area.top) * 0.9 / n)));
}
function cmapGroupAtEvent(e) {
  var chart = cmap.chart, rows = cmap.chartRows;
  if (!chart || !rows || String(cmap.chartView).indexOf("groups") !== 0) return null;
  var r = chart.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, area = chart.chartArea;
  if (!area || y < area.top || y > area.bottom || x > area.right) return null;
  var item = rows[Math.round(chart.scales.y.getValueForPixel(y))];
  return item && !item.head ? item : null;
}
function cmapGroupClick(item) {
  cmap.group = cmap.group === item.at ? null : item.at;
  WCA.tooltip.hide();
  cmapShow();
}
function cmapGroupHover(e) {
  if (String(cmap.chartView).indexOf("groups") !== 0 || !cmap.chart) return;
  var chart = cmap.chart, item = cmapGroupAtEvent(e), r = chart.canvas.getBoundingClientRect();
  chart.canvas.style.cursor = item ? "pointer" : "";
  if (item && e.clientX - r.left < chart.chartArea.left) {
    WCA.tooltip.show(cmap.chartFocus ? CMAP_WORDS.groupsEvery : CMAP_WORDS.keyOnly.replace("{name}", plainText(item.name)), e.clientX, e.clientY);
    cmap.groupTip = true;
  } else if (cmap.groupTip) { cmap.groupTip = false; WCA.tooltip.hide(); }
}
function cmapGroupsBack(box) {
  var back = box.querySelector(".cmap-groups-back");
  if (!cmapFocus()) { if (back) back.remove(); return; }
  if (back) return;
  back = document.createElement("button");
  back.type = "button";
  back.className = "cmap-groups-back";
  back.textContent = CMAP_WORDS.groupsBack;
  back.addEventListener("click", function () { cmap.group = null; WCA.tooltip.hide(); cmapShow(); });
  box.appendChild(back);
}
function cmapNoNumber(entry) {
  var flag = cmapFlag(entry);
  return flag === CMAP_FLAGS.tooFew ? CMAP_WORDS.tooFew : flag === CMAP_FLAGS.tooWide ? CMAP_WORDS.rangeAll : CMAP_WORDS.none.replace("{year}", cmapYearName());
}
function cmapWrap(name, most) {
  var lines = [""];
  name.split(" ").forEach(function (word) {
    var last = lines[lines.length - 1];
    if (last && (last + " " + word).length > most) lines.push(word); else lines[lines.length - 1] = last ? last + " " + word : word;
  });
  return lines.length > 1 ? lines : lines[0];
}
var cmapBarValues = {
  id: "cmapBarValues",
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.on) return;
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = "600 11.5px " + WCA.font; ctx.fillStyle = WCA.colors.ink; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    chart.data.datasets.forEach(function (set, d) {
      if (!chart.isDatasetVisible(d)) return;
      chart.getDatasetMeta(d).data.forEach(function (bar, i) {
        if (o.inside) { cmapValueInside(ctx, set, bar, i); return; }
        if (cmapValue(set.entries[i]) === null || bar.height < 10) return;
        ctx.fillText(cmapShort(set.entries[i]), bar.x + 5, bar.y + 0.5);
      });
    });
    ctx.restore();
  },
};
function cmapPairBar(context) {
  var chart = context.chart, area = chart.chartArea, n = 0;
  chart.data.datasets.forEach(function (set, i) { if (chart.isDatasetVisible(i)) n++; });
  return area && n ? (area.bottom - area.top) / chart.data.labels.length * CMAP_GROUP_SHARE * 0.95 / n : undefined;
}
function cmapRowEmpty(chart, i) {
  return chart.data.datasets.every(function (set, d) { return !chart.isDatasetVisible(d) || set.data[i] === null || set.data[i] === undefined; });
}
var cmapGroupMarks = {
  id: "cmapGroupMarks",
  beforeDraw: function (chart, args, o) {
    if (!o || !o.rows || !chart.chartArea) return;
    var y = chart.scales.y, area = chart.chartArea, ctx = chart.ctx, step = (area.bottom - area.top) / o.rows.length, k = 0;
    ctx.save();
    ctx.fillStyle = cmap.hues.band;
    o.rows.forEach(function (row, i) {
      if (row.head) { k = 0; return; }
      if (k++ % 2 === 0) ctx.fillRect(0, Math.round(y.getPixelForValue(i) - step / 2), chart.width, Math.round(step));
    });
    ctx.restore();
  },
  afterDatasetsDraw: function (chart, args, o) {
    if (!o || !o.rows) return;
    var y = chart.scales.y, area = chart.chartArea, ctx = chart.ctx;
    ctx.save();
    ctx.font = "400 12px " + WCA.font; ctx.fillStyle = WCA.colors.muted; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    o.rows.forEach(function (row, i) { if (!row.head && cmapRowEmpty(chart, i)) ctx.fillText(CMAP_WORDS.noNumber, area.left + 8, y.getPixelForValue(i) + 1); });
    ctx.restore();
  },
};
function cmapValueInside(ctx, set, bar, i) {
  var entry = set.entries[i];
  if (cmapValue(entry) === null) {
    var why = cmapNoNumber(entry), words = set.short + ": " + why.charAt(0).toLowerCase() + why.slice(1);
    ctx.font = "400 13px " + WCA.font; ctx.textAlign = "left";
    ctx.fillStyle = SURFACE; ctx.fillRect(bar.base + 3, bar.y - 9, ctx.measureText(words).width + 10, 19);
    ctx.fillStyle = WCA.colors.muted;
    ctx.fillText(words, bar.base + 8, bar.y + 1);
    return;
  }
  var text = cmapShort(entry);
  ctx.font = "700 15px " + WCA.font;
  var inside = Math.abs(bar.x - bar.base) > ctx.measureText(text).width + 18;
  ctx.fillStyle = inside ? textOn(set.backgroundColor) : WCA.colors.ink; ctx.textAlign = inside ? "right" : "left";
  ctx.fillText(text, inside ? bar.x - 9 : bar.x + 6, bar.y + 1);
}

function cmapTable() {
  var m = cmap.measure, html = "";
  if (m.countywide) {
    html = "<table><caption>" + plainText(m.title) + ", Westchester County</caption><thead><tr><th scope=\"col\">Year</th>" +
      m.series.map(function (line) { return '<th scope="col">' + plainText(line.name) + "</th>"; }).join("") + "</tr></thead><tbody>";
    m.years.forEach(function (year, i) {
      if (!m.series.some(function (line) { return line.values[i] !== null; })) return;
      html += '<tr><th scope="row">' + plainText(m.year_labels[i]) + "</th>" + m.series.map(function (line) {
        return "<td>" + (line.values[i] === null ? "" : cmapNumber(line.values[i])) + "</td>";
      }).join("") + "</tr>";
    });
  } else {
    var keys = ["county", "state"].concat(Object.keys(cmapPlaces()).sort(function (a, b) { return cmapPlaces()[a].name.localeCompare(cmapPlaces()[b].name); }));
    html = "<table><caption>" + plainText(cmapVariant().title) + ", " + plainText(cmapYearName()) + ", by " + cmap.kinds[cmap.kind].one +
           '</caption><thead><tr><th scope="col">Place</th><th scope="col">Number</th><th scope="col">Likely range</th><th scope="col">Note</th></tr></thead><tbody>';
    keys.forEach(function (key) {
      var entry = cmapEntry(key), name = key === "county" ? "Westchester County" : key === "state" ? m.state_name : cmapPlaces()[key].name;
      if ((key === "county" || key === "state") && !m[key][cmap.choice]) return;
      var range = cmapRange(entry), tag = key === "county" || key === "state" ? "" : cmapTag(key);
      html += '<tr><th scope="row">' + plainText(name) + "</th><td>" + cmapShort(entry) + "</td><td>" +
              (range ? cmapNumber(range[0]) + " to " + cmapNumber(range[1]) : "") + "</td><td>" + (tag === "est." ? "WCA estimate" : tag) + "</td></tr>";
    });
  }
  document.getElementById("cmap-table").innerHTML = html + "</tbody></table>";
}

function cmapCopy(text, button, words) {
  function done(ok) {
    button.textContent = ok ? CMAP_WORDS.copied : CMAP_WORDS.notCopied;
    setTimeout(function () { button.textContent = words; }, 2200);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
  else done(false);
}
function cmapAddress() { return location.href.split("#")[0] + cmap.link; }
function cmapViewWords() {
  var m = cmap.measure;
  if (m.countywide) return m.title + ", Westchester County, " + cmapYearName(cmapYearSpan()[0]) + " to " + cmapYearName(cmapYearSpan()[1]);
  var names = cmapPicked().map(function (key) { return cmapPlaces()[key].name; });
  var who = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
  return cmapVariant().title + ", " + cmapYearName() + (names.length ? ": " + who : ", Westchester " + cmap.kinds[cmap.kind].many);
}
function cmapSave(blob, name) {
  var link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () { URL.revokeObjectURL(link.href); }, 4000);
}
function cmapFileName(ending) {
  return ("wca-" + cmap.measure.id + (cmap.measure.countywide ? "" : "-" + cmap.choice + "-" + cmap.kind) + "-" + cmap.measure.years[cmap.year]).replace(/[^a-z0-9-]+/gi, "-").toLowerCase() + ending;
}
function cmapDownloadNumbers() {
  var m = cmap.measure, rows = [];
  function cell(value) { var text = value === null || value === undefined ? "" : String(value); return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text; }
  if (m.countywide) {
    rows.push(["measure", "line", "year", "value", "unit", "likely_low", "likely_high", "source"]);
    m.series.forEach(function (line) {
      m.years.forEach(function (year, i) {
        if (line.values[i] === null) return;
        rows.push([m.title, line.name, year, line.values[i], m.unit, line.low ? line.low[i] : "", line.high ? line.high[i] : "", m.source]);
      });
    });
  } else {
    var variant = cmapVariant(), kind = cmap.kinds[cmap.kind];
    rows.push(["measure", "place", "kind_of_place", "period", "value", "unit", "likely_low", "likely_high", "count", "out_of", "note", "source"]);
    var keys = ["county", "state"].concat(Object.keys(cmapPlaces()).sort(function (a, b) { return cmapPlaces()[a].name.localeCompare(cmapPlaces()[b].name); }));
    keys.forEach(function (key) {
      var outside = key === "county" || key === "state";
      if (outside && !m[key][cmap.choice]) return;
      var name = key === "county" ? "Westchester County" : key === "state" ? m.state_name : cmapPlaces()[key].name;
      m.years.forEach(function (year, i) {
        var entry = cmapEntry(key, cmap.choice, i, true), value = cmapValue(entry), flag = cmapFlag(entry);
        if (value === null && flag !== CMAP_FLAGS.tooFew) return;
        var range = cmapRange(entry) || ["", ""], tag = outside ? "" : cmapTag(key), notes = [];
        if (flag === CMAP_FLAGS.tooFew) notes.push("too few to report");
        if (cmapFlag(cmapKnown(entry)) === CMAP_FLAGS.tooWide) notes.push("too few people surveyed for this number to tell anything");
        if (flag === CMAP_FLAGS.atLeast) notes.push(m.unit === "$" ? "or more" : "at least");
        if (flag === CMAP_FLAGS.small && m.caution && cmapField(entry, "e") === null) notes.push(m.caution);
        if (tag) notes.push(cmap.map.town_area_words[m.town_areas === "town-wide" ? "town-wide" : cmapPlaces()[key].estimate]);
        rows.push([variant.title, name, outside ? (key === "county" ? "county" : "state") : kind.one, year, value, m.unit === "rate" ? m.per : m.unit,
                   range[0] === "" ? "" : Number(range[0].toFixed(2)), range[1] === "" ? "" : Number(range[1].toFixed(2)),
                   cmapField(entry, "n"), cmapField(entry, "d"), notes.join("; "), m.source]);
      });
    });
  }
  var text = rows.map(function (row) { return row.map(cell).join(","); }).join("\r\n");
  cmapSave(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }), cmapFileName(".csv"));
}
function cmapDownloadPicture() {
  var m = cmap.measure, W = 1600, H = 900, pad = 48, sharp = 2, canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  canvas.width = W * sharp; canvas.height = H * sharp;
  ctx.scale(sharp, sharp);
  ctx.fillStyle = SURFACE; ctx.fillRect(0, 0, W, H);
  var span = cmapYearSpan();
  var title = m.countywide ? m.title + ", Westchester County, " + cmapYearName(span[0]) + " to " + cmapYearName(span[1])
                           : cmapVariant().title + ", by " + cmap.kinds[cmap.kind].one + ", " + cmapYearName();
  ctx.fillStyle = WCA.db.title; ctx.font = "600 34px " + WCA.font; ctx.textBaseline = "top";
  ctx.fillText(title, pad, pad, W - 2 * pad);
  ctx.fillStyle = WCA.db.titleRule; ctx.fillRect(pad, pad + 50, W - 2 * pad, 3);
  var top = pad + 78, bottom = H - 96, left = pad;
  function write(text, x, y, width, step, firstX) {
    var line = "", at = firstX === undefined ? x : firstX;
    text.split(" ").forEach(function (word) {
      var longer = line ? line + " " + word : word;
      if (line && at + ctx.measureText(longer).width > x + width) { ctx.fillText(line, at, y); line = word; at = x; y += step; }
      else line = longer;
    });
    if (line) { ctx.fillText(line, at, y); y += step; }
    return y;
  }

  function finish() {
    var lead = document.getElementById("cmap-lead"), name = lead.querySelector(".cmap-lead-name"), line = lead.querySelector(".cmap-lead-line"), fine = lead.querySelector(".cmap-lead-fine");
    var y = top, wide = W - left - pad, number = line.querySelector("b");
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = WCA.colors.green; ctx.font = "700 17px " + WCA.font;
    ctx.fillText(name.textContent.toUpperCase(), left, y + 15);
    y += 62;
    if (number) {
      ctx.fillStyle = WCA.db.title; ctx.font = "700 52px " + WCA.font;
      ctx.fillText(number.textContent, left, y);
      var after = left + ctx.measureText(number.textContent).width + 14;
      ctx.font = "700 26px " + WCA.font;
      y = write(line.textContent.slice(number.textContent.length).trim(), left, y, wide, 34, after);
    } else {
      ctx.fillStyle = WCA.db.title; ctx.font = "600 30px " + WCA.font;
      y = write(line.textContent, left, y - 14, wide, 36);
    }
    if (fine) { ctx.fillStyle = WCA.colors.fine; ctx.font = "400 18px " + WCA.font; y = write(fine.textContent, left, y - 2, wide, 24); }
    ctx.fillStyle = WCA.db.titleRule; ctx.fillRect(left, y - 12, wide, 2);
    y += 6;
    var made = cmap.view === "places" ? cmapPlacesChart() : cmap.view === "groups" ? cmapGroupsChart() : cmapTimeChart();
    if (made && made.key) {
      var kx = left;
      ctx.font = "400 18px " + WCA.font;
      made.key.entries.forEach(function (entry) {
        if (!entry.on) return;
        ctx.fillStyle = entry.color; ctx.fillRect(kx, y, 16, 16);
        ctx.fillStyle = WCA.colors.fine; ctx.fillText(entry.name, kx + 24, y + 14);
        kx += 24 + ctx.measureText(entry.name).width + 26;
      });
      y += 30;
    }
    if (made) {
      var holder = document.createElement("div"), drawing = document.createElement("canvas"), larger = 1.3;
      holder.style.cssText = "position:absolute;left:-9999px;top:0;width:" + Math.round(wide / larger) + "px;height:" + Math.round((bottom - y) / larger) + "px";
      holder.appendChild(drawing);
      document.body.appendChild(holder);
      made.chart.options.animation = false;
      made.chart.options.onResize = null;
      made.chart.options.devicePixelRatio = sharp * larger;
      var copy = new Chart(drawing, made.chart);
      ctx.drawImage(drawing, left, y, wide, bottom - y);
      copy.destroy();
      holder.remove();
    }
    ctx.font = "400 17px " + WCA.font; ctx.fillStyle = WCA.colors.muted; ctx.textBaseline = "alphabetic";
    ctx.fillText(document.getElementById("cmap-source").textContent, pad, H - 58, W - 2 * pad);
    ctx.fillStyle = WCA.colors.green; ctx.font = "600 17px " + WCA.font;
    ctx.fillText(CMAP_CREDIT, pad, H - 30, W - 2 * pad);
    canvas.toBlob(function (blob) { cmapSave(blob, cmapFileName(".png")); }, "image/png");
  }

  if (m.countywide) { finish(); return; }
  var box = document.getElementById("cmap-map"), frame = box.getBoundingClientRect(), svg = box.querySelector("svg");
  var k = (bottom - top) / frame.height, mapW = frame.width * k, mapH = bottom - top, view = svg.getAttribute("viewBox").split(" ").map(Number);
  var unit = 1 / Math.min(mapW / view[2], mapH / view[3]), shapes = "";
  Array.prototype.forEach.call(svg.querySelectorAll(".cmap-shape"), function (shape) {
    shapes += '<path d="' + shape.getAttribute("d") + '" fill="' + getComputedStyle(shape).fill + '" stroke="#FFFFFF" stroke-width="' + (0.9 * unit).toFixed(3) + '"/>';
  });
  cmapPicked().forEach(function (key) {
    if (!cmap.shapes[key]) return;
    shapes += '<path d="' + cmap.shapes[key].d + '" fill="none" stroke="#FFFFFF" stroke-width="' + (5.2 * unit).toFixed(3) + '" stroke-linejoin="round"/>' +
              '<path d="' + cmap.shapes[key].d + '" fill="none" stroke="' + WCA.colors.ink + '" stroke-width="' + (2.4 * unit).toFixed(3) + '" stroke-linejoin="round"/>';
  });
  var image = new Image();
  image.onload = function () {
    ctx.drawImage(image, pad, top, mapW, mapH);
    ctx.save();
    ctx.translate(pad, top);
    Array.prototype.forEach.call(box.querySelectorAll(".cmap-leaders path:not(.halo)"), function (path) {
      var p = path.getAttribute("d").replace(/[ML]/g, " ").trim().split(/\s+/).map(function (n) { return Number(n) * k; });
      [[SURFACE, 4.4], [WCA.colors.ink, 1.6]].forEach(function (pen) {
        ctx.strokeStyle = pen[0]; ctx.lineWidth = pen[1];
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.stroke();
      });
      ctx.fillStyle = WCA.colors.ink; ctx.beginPath(); ctx.arc(p[2], p[3], 3, 0, 2 * Math.PI); ctx.fill();
    });
    Array.prototype.forEach.call(box.querySelectorAll(".cmap-label"), function (label) {
      var inside = label.classList.contains("inside"), x = label.offsetLeft * k, y = label.offsetTop * k, mid = x + label.offsetWidth * k / 2;
      ctx.textBaseline = "top"; ctx.textAlign = inside ? "center" : "left"; ctx.lineJoin = "round";
      [[label.querySelector("b"), 12.5, 0], [label.querySelector("span"), 15, 14.5]].forEach(function (part) {
        ctx.font = "700 " + (part[1] * k).toFixed(1) + "px " + WCA.font;
        if (!inside) { ctx.strokeStyle = SURFACE; ctx.lineWidth = 4.5; ctx.strokeText(part[0].textContent, x, y + part[2] * k); }
        ctx.fillStyle = getComputedStyle(label).color;
        ctx.fillText(part[0].textContent, inside ? mid : x, y + part[2] * k);
      });
    });
    var legend = document.getElementById("cmap-legend"), at = legend.getBoundingClientRect(), rows = legend.querySelectorAll(".cmap-key, .cmap-key-per");
    var kx = (at.left - frame.left) * k + 12, ky = (at.bottom - frame.top) * k - rows.length * 26;
    ctx.fillStyle = SURFACE; ctx.fillRect(kx - 12, ky - 10, mapW - kx + 12, mapH - ky + 10);
    ctx.font = "400 17px " + WCA.font; ctx.textBaseline = "middle"; ctx.textAlign = "left";
    Array.prototype.forEach.call(rows, function (row, i) {
      var swatch = row.querySelector("i");
      if (swatch) { ctx.fillStyle = getComputedStyle(swatch).backgroundColor; ctx.fillRect(kx, ky + i * 26, 19, 17); }
      ctx.fillStyle = WCA.colors.body;
      ctx.fillText(row.textContent, swatch ? kx + 28 : kx, ky + i * 26 + 9);
    });
    ctx.restore();
    left = pad + mapW + 44;
    finish();
  };
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + svg.getAttribute("viewBox") + '" width="' + Math.round(mapW * sharp) +
              '" height="' + Math.round(mapH * sharp) + '">' + shapes + "</svg>");
}

function initSources() {
  var panel = document.getElementById("sources");
  var opener = document.getElementById("sources-open");
  if (!panel || !opener || !panel.showModal) return;
  opener.addEventListener("click", function () { panel.showModal(); });
  panel.querySelector(".sources-close").addEventListener("click", function () { panel.close(); });
  panel.addEventListener("click", function (e) { if (e.target === panel) panel.close(); });
}
initSources();
