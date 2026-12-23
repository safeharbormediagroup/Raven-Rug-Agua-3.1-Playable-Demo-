const TAU = Math.PI * 2;
const WORLD_SIZE = { w: 3000, h: 2200 };

export function createWorldRenderer(ctx, images) {
  let roadPattern = null;
  let roadPatternSource = null;
  const detailPatterns = new Map();
  const fallbackRoad = createFallbackRoadTile();

  function createFallbackRoadTile() {
    const tile = document.createElement('canvas');
    tile.width = 192;
    tile.height = 192;
    const brush = tile.getContext('2d');
    brush.fillStyle = '#8f1e3b';
    brush.fillRect(0, 0, 192, 192);
    brush.strokeStyle = '#e9bd66';
    brush.lineWidth = 4;
    brush.strokeRect(8, 8, 176, 176);
    brush.strokeStyle = '#f5d98e';
    brush.lineWidth = 2;
    brush.strokeRect(15, 15, 162, 162);
    brush.save();
    brush.translate(96, 96);
    brush.rotate(Math.PI / 4);
    brush.strokeStyle = '#f5d98e';
    brush.lineWidth = 3;
    brush.strokeRect(-31, -31, 62, 62);
    brush.strokeStyle = '#7bc9e5';
    brush.lineWidth = 2;
    brush.strokeRect(-19, -19, 38, 38);
    brush.restore();
    for (let i = 0; i < 8; i++) {
      const angle = i * TAU / 8;
      const x = 96 + Math.cos(angle) * 52;
      const y = 96 + Math.sin(angle) * 52;
      brush.fillStyle = i % 2 ? '#f5d98e' : '#72b9df';
      brush.beginPath();
      brush.ellipse(x, y, 5, 10, angle, 0, TAU);
      brush.fill();
    }
    return tile;
  }

  function getRoadPattern() {
    const image = images.rugRoad;
    const source = image?.complete && image.naturalWidth ? image : fallbackRoad;
    if (roadPatternSource !== source) {
      // Bake the ornate carpet art into a correctly sized tile BEFORE
      // creating the repeating pattern. Safari can ignore or mishandle a
      // CanvasPattern transform, leaving the flat red underlay visible.
      // Scaling the image itself makes the design browser-independent.
      const sourceWidth = source.naturalWidth || source.width;
      const sourceHeight = source.naturalHeight || source.height;
      const scale = source === fallbackRoad ? 1 : 0.15;
      const tile = document.createElement('canvas');
      tile.width = Math.max(1, Math.round(sourceWidth * scale));
      tile.height = Math.max(1, Math.round(sourceHeight * scale));
      const tileContext = tile.getContext('2d');
      if (tileContext) {
        tileContext.drawImage(source, 0, 0, tile.width, tile.height);
        const candidate = ctx.createPattern(tile, 'repeat');
        if (candidate) {
          roadPattern = candidate;
          roadPatternSource = source;
        }
      }
    }
    return roadPattern;
  }

  function getDetailPattern(worldIndex) {
    if (detailPatterns.has(worldIndex)) return detailPatterns.get(worldIndex);
    const tile = document.createElement('canvas');
    tile.width = 144;
    tile.height = 144;
    const brush = tile.getContext('2d');
    const ink = worldIndex === 1 ? 'rgba(174,246,226,.62)' : worldIndex === 0 ? 'rgba(255,228,160,.7)' : 'rgba(255,208,123,.66)';
    brush.strokeStyle = ink;
    brush.lineWidth = 1.5;
    brush.beginPath();
    brush.moveTo(72, 9); brush.quadraticCurveTo(80, 27, 72, 38); brush.quadraticCurveTo(64, 27, 72, 9);
    brush.moveTo(72, 135); brush.quadraticCurveTo(80, 117, 72, 106); brush.quadraticCurveTo(64, 117, 72, 135);
    brush.moveTo(9, 72); brush.quadraticCurveTo(27, 64, 38, 72); brush.quadraticCurveTo(27, 80, 9, 72);
    brush.moveTo(135, 72); brush.quadraticCurveTo(117, 64, 106, 72); brush.quadraticCurveTo(117, 80, 135, 72);
    brush.moveTo(72, 38); brush.bezierCurveTo(91, 48, 96, 59, 72, 72); brush.bezierCurveTo(48, 59, 53, 48, 72, 38);
    brush.moveTo(72, 106); brush.bezierCurveTo(91, 96, 96, 85, 72, 72); brush.bezierCurveTo(48, 85, 53, 96, 72, 106);
    brush.moveTo(38, 72); brush.bezierCurveTo(48, 53, 59, 48, 72, 72); brush.bezierCurveTo(59, 96, 48, 91, 38, 72);
    brush.moveTo(106, 72); brush.bezierCurveTo(96, 53, 85, 48, 72, 72); brush.bezierCurveTo(85, 96, 96, 91, 106, 72);
    brush.stroke();
    brush.fillStyle = worldIndex === 1 ? 'rgba(255,205,145,.66)' : 'rgba(255,244,201,.74)';
    brush.beginPath(); brush.arc(72, 72, 3, 0, TAU); brush.fill();
    for (const [x, y] of [[25, 25], [119, 25], [25, 119], [119, 119]]) {
      brush.beginPath(); brush.arc(x, y, 2, 0, TAU); brush.fill();
    }
    const pattern = ctx.createPattern(tile, 'repeat');
    detailPatterns.set(worldIndex, pattern);
    return pattern;
  }

  function traceLandShape(island, x = island.x, y = island.y, expand = 0, worldIndex = 0) {
    const rx = Math.max(1, island.rx + expand);
    const ry = Math.max(1, island.ry + expand);
    const seed = (island.x * 0.013 + island.y * 0.017 + (island.id?.length || 0)) % TAU;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const angle = i / 64 * TAU;
      const radius = 1 + 0.023 * Math.sin(angle * 5 + seed) + 0.014 * Math.sin(angle * 9 - seed * 1.7);
      let px;
      let py;
      if (worldIndex === 2) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        px = Math.sign(cos) * Math.pow(Math.abs(cos), 0.44) * rx * radius;
        py = Math.sign(sin) * Math.pow(Math.abs(sin), 0.44) * ry * radius;
      } else {
        px = Math.cos(angle) * rx * radius;
        py = Math.sin(angle) * ry * radius;
      }
      if (i === 0) ctx.moveTo(x + px, y + py);
      else ctx.lineTo(x + px, y + py);
    }
    ctx.closePath();
  }

  function cloudPuff(x, y, radius, color = '#fff') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x - radius * 0.48, y + 3, radius * 0.64, radius * 0.42, 0, 0, TAU);
    ctx.ellipse(x + radius * 0.22, y, radius * 0.78, radius * 0.55, 0, 0, TAU);
    ctx.ellipse(x + radius * 0.78, y + 5, radius * 0.54, radius * 0.38, 0, 0, TAU);
    ctx.fill();
  }

  function drawSeaFan(x, y, scale = 1, phase = 0, alpha = 0.2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    for (let stem = -2; stem <= 2; stem++) {
      const sway = Math.sin(phase + stem * 0.8) * 7 * scale;
      ctx.strokeStyle = stem % 2 ? '#50d9c0' : '#e98cbb';
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.moveTo(stem * 8 * scale, 10 * scale);
      ctx.bezierCurveTo(stem * 10 * scale + sway, -12 * scale, stem * 15 * scale - sway, -34 * scale, stem * 12 * scale + sway, -57 * scale);
      ctx.stroke();
      for (let leaf = 1; leaf <= 3; leaf++) {
        const ly = -leaf * 14 * scale;
        ctx.beginPath();
        ctx.moveTo(stem * 9 * scale + sway * 0.3, ly);
        ctx.quadraticCurveTo((stem * 9 + (leaf % 2 ? -11 : 11)) * scale + sway, ly - 9 * scale, (stem * 9 + (leaf % 2 ? -14 : 14)) * scale + sway, ly - 15 * scale);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSmallFish(x, y, scale, direction, time, tint) {
    const bob = Math.sin(time * 1.5 + x * 0.01) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(direction, 1);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13 * scale, 6 * scale, 0, 0, TAU);
    ctx.moveTo(-11 * scale, 0);
    ctx.lineTo(-20 * scale, -7 * scale);
    ctx.lineTo(-19 * scale, 7 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(235,255,247,.7)';
    ctx.beginPath(); ctx.arc(6 * scale, -1 * scale, 1.2 * scale, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawJellyfish(x, y, scale, time, phase) {
    const float = Math.sin(time * 0.72 + phase) * 8;
    ctx.save();
    ctx.translate(x, y + float);
    ctx.globalAlpha = 0.22;
    ctx.shadowColor = '#9bf4ff';
    ctx.shadowBlur = 22;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 40 * scale);
    glow.addColorStop(0, 'rgba(162,244,255,.7)');
    glow.addColorStop(1, 'rgba(93,164,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 40 * scale, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#b88bf0';
    ctx.beginPath(); ctx.ellipse(0, 0, 13 * scale, 9 * scale, 0, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = '#8fefff'; ctx.lineWidth = 1.6 * scale;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4 * scale, -1);
      ctx.quadraticCurveTo(i * 5 * scale + Math.sin(time + i) * 3, 12 * scale, i * 4 * scale + Math.sin(time * 1.2 + i) * 5, 23 * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAtmosphere(worldIndex, time) {
    const palettes = [
      ['#102c58', '#4b6397', '#dfbb93'],
      ['#03182f', '#07516b', '#128e83'],
      ['#17182f', '#43314c', '#91624e'],
    ];
    const palette = palettes[worldIndex] || palettes[0];
    const gradient = ctx.createLinearGradient(0, 0, WORLD_SIZE.w * 0.12, WORLD_SIZE.h);
    gradient.addColorStop(0, palette[0]);
    gradient.addColorStop(0.52, palette[1]);
    gradient.addColorStop(1, palette[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WORLD_SIZE.w, WORLD_SIZE.h);

    for (let i = 0; i < 7; i++) {
      const x = 100 + i * 455 + Math.sin(time * 0.12 + i) * 48;
      const y = 160 + (i % 3) * 610;
      const glow = ctx.createRadialGradient(x, y, 5, x, y, 460);
      if (worldIndex === 1) {
        glow.addColorStop(0, 'rgba(69,224,204,.15)');
        glow.addColorStop(1, 'rgba(35,115,183,0)');
      } else if (worldIndex === 0) {
        glow.addColorStop(0, 'rgba(255,215,139,.13)');
        glow.addColorStop(1, 'rgba(190,174,255,0)');
      } else {
        glow.addColorStop(0, 'rgba(255,177,112,.12)');
        glow.addColorStop(1, 'rgba(158,119,227,0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(x - 460, y - 460, 920, 920);
    }

    if (worldIndex === 0) {
      for (let i = 0; i < 46; i++) {
        const x = ((i * 379 + time * (5 + i % 4)) % (WORLD_SIZE.w + 240)) - 120;
        const y = (i * 193 + Math.sin(time * 0.18 + i) * 25) % WORLD_SIZE.h;
        ctx.globalAlpha = 0.1 + (i % 4) * 0.025;
        cloudPuff(x, y, 38 + (i % 4) * 13, i % 3 ? '#f7f5ff' : '#e5d8ff');
      }
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = '#ffe9ac';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const x = 280 + i * 580;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + Math.sin(time * 0.16 + i) * 120, 130, x + 150, 310);
        ctx.stroke();
      }
      for (let i = 0; i < 22; i++) {
        const x = (i * 181) % WORLD_SIZE.w;
        const y = (i * 269 + 40) % WORLD_SIZE.h;
        const pulse = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(time * 1.1 + i));
        ctx.globalAlpha = pulse;
        ctx.fillStyle = i % 3 ? '#fff0ba' : '#b8f5ff';
        ctx.beginPath(); ctx.arc(x, y, 1.5 + i % 2, 0, TAU); ctx.fill();
      }
    } else if (worldIndex === 1) {
      for (let ray = 0; ray < 6; ray++) {
        const sourceX = 210 + ray * 505 + Math.sin(time * 0.15 + ray) * 40;
        const beam = ctx.createLinearGradient(sourceX, 0, sourceX + 140, 1120);
        beam.addColorStop(0, 'rgba(188,255,238,.13)');
        beam.addColorStop(0.6, 'rgba(111,243,225,.035)');
        beam.addColorStop(1, 'rgba(96,219,237,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(sourceX - 22, 0);
        ctx.lineTo(sourceX + 62, 0);
        ctx.lineTo(sourceX + 330, 1180);
        ctx.lineTo(sourceX - 255, 1180);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 20; i++) {
        const x = (i * 151 + Math.sin(time * 0.16 + i) * 30 + WORLD_SIZE.w) % WORLD_SIZE.w;
        const y = (WORLD_SIZE.h - ((i * 177 + time * (9 + i % 5)) % WORLD_SIZE.h));
        drawSeaFan(x, y, 0.45 + (i % 3) * 0.17, time * 0.5 + i, 0.11);
      }
      for (let i = 0; i < 13; i++) {
        const x = (i * 263 + time * (8 + i % 3)) % (WORLD_SIZE.w + 120) - 60;
        const y = 150 + ((i * 257 + Math.sin(time * 0.23 + i) * 42) % (WORLD_SIZE.h - 300));
        drawSmallFish(x, y, 0.48 + (i % 4) * 0.12, i % 2 ? 1 : -1, time, i % 3 ? '#c7f8f4' : '#ffb6dc');
      }
      for (let i = 0; i < 8; i++) {
        const x = (i * 389 + 240) % WORLD_SIZE.w;
        const y = (i * 311 + 230) % WORLD_SIZE.h;
        drawJellyfish(x, y, 0.48 + (i % 3) * 0.15, time, i);
      }
      for (let i = 0; i < 58; i++) {
        const x = (i * 263 + Math.sin(time * 0.22 + i) * 28) % WORLD_SIZE.w;
        const y = WORLD_SIZE.h - ((i * 137 + time * (12 + i % 5)) % WORLD_SIZE.h);
        const radius = 1.8 + (i % 4) * 1.15;
        ctx.globalAlpha = 0.12 + (i % 3) * 0.035;
        ctx.strokeStyle = '#c7fff4';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.stroke();
      }
    } else {
      for (let i = 0; i < 42; i++) {
        const x = (i * 173 + 70) % WORLD_SIZE.w;
        const y = (i * 281 + 80) % WORLD_SIZE.h;
        const h = 70 + (i % 5) * 32;
        const w = 24 + (i % 4) * 10;
        ctx.globalAlpha = 0.09 + (i % 3) * 0.025;
        ctx.fillStyle = i % 2 ? '#332e59' : '#294658';
        ctx.beginPath();
        ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.8, y - h * 0.84); ctx.lineTo(x, y - h);
        ctx.lineTo(x + w * 0.78, y - h * 0.82); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = i % 3 ? '#f7c979' : '#9beeff';
        for (let row = 0; row < 3; row++) {
          ctx.fillRect(x - 7, y - h * 0.72 + row * 16, 4, 7);
          ctx.fillRect(x + 4, y - h * 0.72 + row * 16, 4, 7);
        }
      }
      for (let i = 0; i < 88; i++) {
        const x = (i * 173) % WORLD_SIZE.w;
        const y = (i * 281) % WORLD_SIZE.h;
        ctx.globalAlpha = 0.22 + 0.2 * Math.sin(time * 2 + i);
        ctx.fillStyle = i % 3 ? '#ffdc91' : '#a6f2ff';
        ctx.beginPath(); ctx.arc(x, y, 1.3 + i % 2, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawIslandMedallion(island, worldIndex, index) {
    const centerX = island.x + Math.cos(index * 2.4) * island.rx * 0.09;
    const centerY = island.y + Math.sin(index * 1.9) * island.ry * 0.08;
    const rx = island.rx * 0.45;
    const ry = island.ry * 0.35;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(index % 2 ? -0.13 : 0.11);
    ctx.globalAlpha = worldIndex === 1 ? 0.47 : 0.39;
    ctx.fillStyle = getRoadPattern();
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.74;
    ctx.strokeStyle = worldIndex === 1 ? 'rgba(179,246,223,.72)' : 'rgba(255,224,151,.72)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,234,183,.54)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, rx - 9, ry - 7, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawIslands(islands, worldIndex, theme) {
    islands.forEach((island, index) => {
      ctx.save();
      if (worldIndex === 0) {
        for (let i = 0; i < 18; i++) {
          const angle = i / 18 * TAU;
          const puffX = island.x + Math.cos(angle) * island.rx * 0.96;
          const puffY = island.y + Math.sin(angle) * island.ry * 0.93;
          ctx.globalAlpha = 0.48 + 0.12 * Math.sin(index + i);
          cloudPuff(puffX, puffY, 31 + (i % 3) * 6, i % 2 ? '#f3f0ff' : '#fff7e8');
        }
      }
      ctx.globalAlpha = 1;
      const shadow = ctx.createRadialGradient(island.x, island.y + 34, island.rx * 0.18, island.x, island.y + 34, island.rx * 1.12);
      shadow.addColorStop(0, worldIndex === 0 ? 'rgba(21,30,76,.37)' : 'rgba(1,14,42,.5)');
      shadow.addColorStop(1, 'rgba(5,13,39,0)');
      ctx.fillStyle = shadow;
      ctx.beginPath(); ctx.ellipse(island.x + 10, island.y + 38, island.rx * 1.12, island.ry * 1.05, 0, 0, TAU); ctx.fill();

      const rim = ctx.createLinearGradient(island.x, island.y - island.ry, island.x, island.y + island.ry);
      if (worldIndex === 0) {
        rim.addColorStop(0, '#f6f2ff'); rim.addColorStop(0.54, '#b8e9e3'); rim.addColorStop(1, '#536c9a');
      } else if (worldIndex === 1) {
        rim.addColorStop(0, '#64d7c5'); rim.addColorStop(0.55, '#256e85'); rim.addColorStop(1, '#123e64');
      } else {
        rim.addColorStop(0, '#d8b982'); rim.addColorStop(0.58, '#76516b'); rim.addColorStop(1, '#302942');
      }
      ctx.fillStyle = rim;
      traceLandShape(island, island.x + 3, island.y + 18, 11, worldIndex); ctx.fill();
      ctx.strokeStyle = worldIndex === 1 ? 'rgba(139,255,224,.65)' : 'rgba(244,212,140,.52)';
      ctx.lineWidth = 3;
      traceLandShape(island, island.x, island.y + 7, 4, worldIndex); ctx.stroke();

      const surface = ctx.createLinearGradient(island.x - island.rx * 0.5, island.y - island.ry, island.x + island.rx * 0.65, island.y + island.ry);
      const landColors = theme.islands || ['#5e9e8e', '#75baa0', '#6a8ea4'];
      const base = landColors[index % landColors.length];
      surface.addColorStop(0, base);
      surface.addColorStop(0.48, worldIndex === 1 ? '#367a78' : worldIndex === 0 ? '#668d84' : '#594f72');
      surface.addColorStop(1, worldIndex === 1 ? '#174f67' : worldIndex === 0 ? '#547a78' : '#34364f');
      ctx.fillStyle = surface;
      traceLandShape(island, island.x, island.y, -4, worldIndex); ctx.fill();
      ctx.strokeStyle = worldIndex === 1 ? 'rgba(183,255,223,.74)' : 'rgba(255,218,142,.68)';
      ctx.lineWidth = 3;
      traceLandShape(island, island.x, island.y, -7, worldIndex); ctx.stroke();

      ctx.save();
      traceLandShape(island, island.x, island.y, -9, worldIndex); ctx.clip();
      ctx.globalAlpha = worldIndex === 1 ? 0.17 : 0.15;
      ctx.fillStyle = getDetailPattern(worldIndex);
      ctx.fillRect(island.x - island.rx, island.y - island.ry, island.rx * 2, island.ry * 2);
      ctx.globalAlpha = 1;
      for (let i = 0; i < 22; i++) {
        const angle = i * 2.399 + index * 0.8;
        const x = island.x + Math.cos(angle) * island.rx * (0.62 + (i % 4) * 0.075);
        const y = island.y + Math.sin(angle) * island.ry * (0.58 + (i % 3) * 0.09);
        if (worldIndex === 1) {
          ctx.globalAlpha = 0.34 + (i % 3) * 0.08;
          ctx.fillStyle = i % 2 ? '#f7a7bf' : '#ffcf89';
          ctx.beginPath(); ctx.arc(x, y, 2.3 + i % 3, 0, TAU); ctx.fill();
        } else if (worldIndex === 0) {
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = i % 2 ? '#f8e8b8' : '#c3f3df';
          ctx.beginPath(); ctx.ellipse(x, y, 5 + i % 3, 2.5 + i % 2, angle, 0, TAU); ctx.fill();
        } else {
          ctx.globalAlpha = 0.38;
          ctx.fillStyle = i % 2 ? '#ffdf9c' : '#a8edeb';
          ctx.beginPath(); ctx.arc(x, y, 2 + i % 2, 0, TAU); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      drawIslandMedallion(island, worldIndex, index);

      if (worldIndex === 1) {
        for (let i = 0; i < 5; i++) {
          const angle = i * 1.25 + index;
          drawSeaFan(island.x + Math.cos(angle) * island.rx * 0.83, island.y + Math.sin(angle) * island.ry * 0.72, 0.42 + (i % 2) * 0.13, index + i, 0.68);
        }
      }
      ctx.restore();
    });
  }

  function roadPoints(length, radius, worldIndex) {
    const steps = Math.max(10, Math.ceil(length / 34));
    const amplitude = worldIndex === 1 ? 13 : worldIndex === 0 ? 10 : 7;
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const envelope = Math.sin(Math.PI * t);
      const wave = Math.sin(t * Math.PI * 3.3 + radius * 0.01) * amplitude * envelope;
      points.push([length * t, wave]);
    }
    return points;
  }

  function traceRoad(points, offsetY = 0) {
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y + offsetY);
      else ctx.lineTo(x, y + offsetY);
    });
  }

  function drawPaths(paths, worldIndex, pathRadius, currents, time) {
    const width = pathRadius * 2;
    for (const path of paths) {
      const dx = path.b[0] - path.a[0];
      const dy = path.b[1] - path.a[1];
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      ctx.save();
      ctx.translate(path.a[0], path.a[1]);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const points = roadPoints(length, pathRadius, worldIndex);

      traceRoad(points, 10);
      ctx.strokeStyle = 'rgba(1,10,32,.38)';
      ctx.lineWidth = width + 24;
      ctx.stroke();
      traceRoad(points);
      ctx.strokeStyle = '#38273c';
      ctx.lineWidth = width + 12;
      ctx.stroke();
      traceRoad(points);
      ctx.strokeStyle = '#d7a74d';
      ctx.lineWidth = width + 6;
      ctx.stroke();
      traceRoad(points);
      ctx.strokeStyle = '#771f39';
      ctx.lineWidth = width;
      ctx.stroke();
      traceRoad(points);
      ctx.strokeStyle = '#ae2948';
      ctx.lineWidth = width - 8;
      ctx.stroke();
      traceRoad(points);
      ctx.globalAlpha = 0.94;
      ctx.strokeStyle = getRoadPattern() || '#a32945';
      ctx.lineWidth = width - 12;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      for (const side of [-1, 1]) {
        traceRoad(points, side * (width * 0.415));
        ctx.strokeStyle = '#f3d27e';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        traceRoad(points, side * (width * 0.365));
        ctx.strokeStyle = 'rgba(50,36,71,.48)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    if (worldIndex === 1) {
      for (const current of currents || []) {
        ctx.save();
        ctx.translate(current.x, current.y);
        ctx.rotate(time * 0.16);
        ctx.strokeStyle = 'rgba(131,255,232,.3)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 17]);
        ctx.beginPath(); ctx.arc(0, 0, current.r * 0.48, 0.1, Math.PI * 1.72); ctx.stroke();
        ctx.setLineDash([3, 14]);
        ctx.beginPath(); ctx.arc(0, 0, current.r * 0.75, Math.PI * 1.05, Math.PI * 2.65); ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 7; i++) {
          const angle = time * 0.28 + i * TAU / 7;
          const r = current.r * (0.38 + (i % 3) * 0.13);
          ctx.fillStyle = 'rgba(194,255,232,.7)';
          ctx.beginPath(); ctx.arc(Math.cos(angle) * r, Math.sin(angle) * r, 1.7 + i % 2, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  function drawSprite(image, x, y, height, rotation = 0) {
    if (!image?.complete || !image.naturalWidth) return;
    const width = height * image.naturalWidth / image.naturalHeight;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  function drawScenery(scenery, time, worldIndex) {
    for (const prop of scenery || []) {
      const image = images[prop.image];
      if (!image?.complete || !image.naturalWidth) continue;
      const idle = prop.float ? Math.sin(time * 0.8 + prop.x * 0.01) * 3 : 0;
      if (prop.glow) {
        ctx.save();
        ctx.globalAlpha = 0.2 + 0.06 * Math.sin(time * 1.6 + prop.x * 0.02);
        ctx.shadowColor = worldIndex === 1 ? '#6fffe3' : '#ffd47e';
        ctx.shadowBlur = 28;
        ctx.fillStyle = ctx.shadowColor;
        ctx.beginPath(); ctx.ellipse(prop.x, prop.y + idle, prop.height * 0.28, prop.height * 0.09, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      drawSprite(image, prop.x, prop.y + idle, prop.height, prop.rotation || 0);
    }
  }

  function drawObstacle(obstacle, worldIndex, time, index) {
    ctx.save();
    ctx.translate(obstacle.x, obstacle.y);
    const scale = obstacle.r * 2.7;
    ctx.fillStyle = worldIndex === 1 ? 'rgba(1,22,48,.3)' : 'rgba(16,18,47,.27)';
    ctx.beginPath(); ctx.ellipse(4, 10, obstacle.r * 1.3, obstacle.r * 0.72, 0, 0, TAU); ctx.fill();
    if (worldIndex === 1 && images.aguaCoral?.complete && images.aguaCoral.naturalWidth) {
      const height = Math.min(104, scale + 12);
      ctx.restore();
      drawSprite(images.aguaCoral, obstacle.x, obstacle.y - 8, height, Math.sin(time * 0.5 + index) * 0.06);
      if (obstacle.kind === 'reef') {
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.shadowColor = '#b8fff0'; ctx.shadowBlur = 8;
        ctx.fillStyle = '#d7fff0';
        ctx.beginPath(); ctx.arc(obstacle.x + obstacle.r * 0.46, obstacle.y - obstacle.r * 0.28, 2.8, 0, TAU); ctx.fill();
        ctx.restore();
      }
      return;
    }
    if (worldIndex === 1) {
      drawSeaFan(0, 4, 0.68, time + index, 0.95);
      ctx.fillStyle = obstacle.kind === 'reef' ? '#efa5a7' : '#57d9b5';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.ellipse(i * obstacle.r * 0.45, -obstacle.r * 0.12, obstacle.r * 0.3, obstacle.r * 0.22, i * 0.3, 0, TAU); ctx.fill();
      }
    } else if (worldIndex === 2) {
      const tower = ctx.createLinearGradient(-obstacle.r, -obstacle.r, obstacle.r, obstacle.r);
      tower.addColorStop(0, '#e2c48a'); tower.addColorStop(0.5, '#846080'); tower.addColorStop(1, '#34324f');
      ctx.fillStyle = tower;
      ctx.beginPath(); ctx.roundRect(-obstacle.r * 0.72, -obstacle.r, obstacle.r * 1.44, obstacle.r * 1.62, 12); ctx.fill();
      ctx.fillStyle = '#e7ba70';
      ctx.beginPath(); ctx.moveTo(-obstacle.r * 0.9, -obstacle.r * 0.82); ctx.lineTo(0, -obstacle.r * 1.45); ctx.lineTo(obstacle.r * 0.9, -obstacle.r * 0.82); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a9eeff';
      ctx.shadowColor = '#a9eeff'; ctx.shadowBlur = 9;
      ctx.fillRect(-5, -obstacle.r * 0.57, 4, 9); ctx.fillRect(3, -obstacle.r * 0.57, 4, 9);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,222,151,.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-obstacle.r * 0.6, 8); ctx.lineTo(obstacle.r * 0.6, 8); ctx.stroke();
    } else if (obstacle.kind === 'rock') {
      const stone = ctx.createLinearGradient(-obstacle.r, -obstacle.r, obstacle.r, obstacle.r);
      stone.addColorStop(0, '#d0c4cd'); stone.addColorStop(0.42, '#8fa7a7'); stone.addColorStop(1, '#566a83');
      ctx.fillStyle = stone;
      ctx.beginPath(); ctx.moveTo(-obstacle.r, 8); ctx.quadraticCurveTo(-obstacle.r * 1.1, -obstacle.r * 0.4, -obstacle.r * 0.35, -obstacle.r * 0.83); ctx.quadraticCurveTo(obstacle.r * 0.5, -obstacle.r * 1.03, obstacle.r, -2); ctx.quadraticCurveTo(obstacle.r * 0.72, obstacle.r * 0.65, 0, obstacle.r * 0.67); ctx.quadraticCurveTo(-obstacle.r * 0.8, obstacle.r * 0.56, -obstacle.r, 8); ctx.fill();
      ctx.globalAlpha = 0.52; ctx.strokeStyle = '#f5eee0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-obstacle.r * 0.5, -obstacle.r * 0.24); ctx.quadraticCurveTo(0, -obstacle.r * 0.69, obstacle.r * 0.45, -obstacle.r * 0.24); ctx.stroke();
    } else {
      for (let i = 0; i < 7; i++) {
        const angle = i * TAU / 7;
        const radius = obstacle.r * (0.2 + (i % 3) * 0.16);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * 0.72 - 4;
        const color = ['#4c9b75', '#77b37a', '#b9c985'][i % 3];
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.ellipse(x, y, obstacle.r * 0.38, obstacle.r * 0.28, angle, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#f4d68f';
      ctx.beginPath(); ctx.arc(0, -8, 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawWayfinding(islands, labels, worldIndex, time) {
    islands.forEach((island, index) => {
      const x = island.x + island.rx * 0.32;
      const y = island.y + island.ry * 0.55;
      const label = labels[index].split(' ').slice(0, 2).join(' ');
      const pulse = 0.65 + 0.12 * Math.sin(time * 1.4 + index);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(22,22,39,.58)';
      ctx.beginPath(); ctx.ellipse(0, 14, 46, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = worldIndex === 1 ? 'rgba(9,51,66,.86)' : 'rgba(56,37,56,.86)';
      ctx.strokeStyle = worldIndex === 1 ? 'rgba(160,239,217,.86)' : 'rgba(248,211,137,.88)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(-51, -10, 102, 24, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff1c9';
      ctx.font = '800 8px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 2, 90);
      ctx.restore();
    });
  }

  function drawSurfaceGlints(worldIndex, time, islands) {
    for (let i = 0; i < 28; i++) {
      const x = (i * 317 + 62) % WORLD_SIZE.w;
      const y = (i * 197 + 94) % WORLD_SIZE.h;
      const onLand = islands.some((island) => {
        const dx = (x - island.x) / island.rx;
        const dy = (y - island.y) / island.ry;
        return dx * dx + dy * dy < 0.72;
      });
      if (onLand && i % 3 !== 0) continue;
      const pulse = 0.24 + 0.26 * (0.5 + 0.5 * Math.sin(time * 1.8 + i * 1.4));
      ctx.globalAlpha = pulse;
      ctx.fillStyle = worldIndex === 1 ? '#b9fff1' : '#ffe9b2';
      ctx.beginPath();
      ctx.moveTo(x, y - 4); ctx.lineTo(x + 1.4, y - 1); ctx.lineTo(x + 4, y); ctx.lineTo(x + 1.4, y + 1.2); ctx.lineTo(x, y + 4); ctx.lineTo(x - 1.2, y + 1.2); ctx.lineTo(x - 4, y); ctx.lineTo(x - 1.2, y - 1); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWorld({ worldIndex, time, theme, islands, paths, obstacles, currents, scenery, pathRadius }) {
    drawAtmosphere(worldIndex, time);
    drawIslands(islands, worldIndex, theme);
    drawPaths(paths, worldIndex, pathRadius, currents, time);
    drawScenery(scenery, time, worldIndex);
    obstacles.forEach((obstacle, index) => drawObstacle(obstacle, worldIndex, time, index));
    drawWayfinding(islands, theme.labels, worldIndex, time);
    drawSurfaceGlints(worldIndex, time, islands);
  }

  // A loaded WebP is not enough: Safari must be able to paint its actual
  // ornate design. Check the SAME CanvasPattern used by drawPaths on the
  // SAME canvas context, before dismissing the loading screen.
  function verifyOrnateRug() {
    const art = images.rugRoad;
    if (!art || !art.complete || art.naturalWidth <= 0 || art.naturalHeight <= 0) return false;
    const pattern = getRoadPattern();
    if (!pattern || roadPatternSource !== art) return false;
    const testWidth = Math.min(112, ctx.canvas.width);
    const testHeight = Math.min(112, ctx.canvas.height);
    if (testWidth < 16 || testHeight < 16) return false;
    ctx.save();
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ae2948';
      ctx.fillRect(0, 0, testWidth, testHeight);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, testWidth, testHeight);
      const pixels = ctx.getImageData(0, 0, testWidth, testHeight).data;
      // A flat red strip won't have the multiple colors of the rug design.
      const colors = new Set();
      for (let y = 5; y < testHeight - 5; y += 9) {
        for (let x = 5; x < testWidth - 5; x += 9) {
          const i = (y * testWidth + x) * 4;
          colors.add([pixels[i] >> 4, pixels[i + 1] >> 4, pixels[i + 2] >> 4].join(','));
        }
      }
      return colors.size >= 5;
    } catch (error) {
      console.warn('[RAVEN RUG] Rug paint check failed:', error);
      return false;
    } finally {
      ctx.restore();
    }
  }

  return { drawWorld, verifyOrnateRug };
}
