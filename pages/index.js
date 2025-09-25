import { useRef, useState } from 'react';

export default function Home() {
    const fileRef = useRef(null);
    const [imageSrc, setImageSrc] = useState(null);
    const [pixelMap, setPixelMap] = useState(null);
    const [imgDims, setImgDims] = useState({ w: 0, h: 0 });

    // User picks a file
    function onFileChange(e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const url = URL.createObjectURL(f);

        const img = new Image();
        img.onload = () => {
            setImageSrc(url);
            setImgDims({ w: img.width, h: img.height });
            // auto-extract pixel map (image is assumed already 10-level greyscale)
            extractPixelMap(img);
        };
        img.onerror = () => {
            alert('Impossible de charger l\\'image.');
        };
        img.src = url;
    }

    // Extract pixel values directly from uploaded image (no re-quantization)
    function extractPixelMap(img) {
        // draw to offscreen canvas
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);

        try {
            const imageData = ctx.getImageData(0, 0, c.width, c.height);
            const d = imageData.data;
            const w = c.width;
            const h = c.height;
            const map = new Array(h);
            for (let y = 0; y < h; y++) {
                const row = new Array(w);
                for (let x = 0; x < w; x++) {
                    const i = (y * w + x) * 4;
                    const grey = d[i]; // assume R==G==B for true greyscale
                    const val = Math.round(grey / 28); // 0..9
                    row[x] = Math.max(0, Math.min(9, val));
                }
                map[y] = row;
            }
            setPixelMap(map);
        } catch (err) {
            console.error('Failed to read imageData:', err);
            alert('Impossible de lire les pixels (CORS ou format non pris en charge).');
        }
    }

    // Render numeric grid (returns HTML elements)
    function renderGrid(map) {
        if (!map) return null;
        const rows = map.length;
        const cols = map[0].length;
        const style = {
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
                  gridTemplateRows: `repeat(${rows}, 1fr)`
        };

        return (
            <div className="pixel-grid" style={style}>
            {map.flatMap((row, yi) =>
                row.map((v, xi) => (
                    <div className="pixel-cell" key={`${yi}-${xi}`}>{v}</div>
                ))
            )}
            </div>
        );
    }

    // Print: open isolated window, inject minimal CSS and perfect alignment using aspect-ratio
    function onPrint() {
        if (!imageSrc || !pixelMap) {
            alert('Veuillez d\\'abord charger une image et générer la carte de pixels.');
            return;
        }
        const w = pixelMap[0].length;
        const h = pixelMap.length;

        // Build pixel-grid HTML (numbers as divs)
        const cellsHtml = pixelMap.map(row =>
        row.map(v => `<div class="pixel-cell">${v}</div>`).join('')
        ).join('');

        const html = `<!doctype html>
        <html lang="fr">
        <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Impression - Carte de Pixels</title>
        <style>
        @page { margin: 0.5in; size: A4; }
        html,body { margin:0; padding:0; height:100%; }
        .page { margin:0; padding:0; display:flex; justify-content:center; align-items:center; }
        .page + .page { page-break-before: always; }

        .ratio-box { width:95%; aspect-ratio: ${w} / ${h}; display:block; }
        .ratio-box > img, .ratio-box > .pixel-grid { width:100%; height:100%; object-fit: fill; display:block; position:relative; }

        .pixel-grid { display:grid; grid-template-columns: repeat(${w}, 1fr); grid-template-rows: repeat(${h}, 1fr); width:100%; height:100%; }
        .pixel-cell { display:flex; align-items:center; justify-content:center; font-size:8px; border: 0.25px solid #e0e0e0; }

        @media print { .pixel-cell { font-size:6px; } }
        </style>
        </head>
        <body>
        <div class="page">
        <div class="ratio-box">
        <img src="${imageSrc}" alt="Originale">
        </div>
        </div>
        <div class="page">
        <div class="ratio-box">
        <div class="pixel-grid">
        ${cellsHtml}
        </div>
        </div>
        </div>
        <script>window.onload = () => window.print();</script>
        </body>
        </html>`;

        const win = window.open('', '_blank');
        if (!win) {
            alert('Impossible d\'ouvrir la fenêtre d\\'impression (bloqueur de popups?).');
            return;
        }
        win.document.write(html);
        win.document.close();
    }

    return (
        <div className="container">
        <div className="header">
        <h1>Carte de Pixels — 10 niveaux (0–9)</h1>
        <div>Upload an image already quantized to 10 greyscale levels (0 = white, 9 = black).</div>
        </div>

        <div className="controls">
        <label className="input-file">
        <input type="file" accept="image/*" onChange={onFileChange} ref={fileRef} />
        </label>
        <button className="btn" onClick={onPrint} title="Imprimer (2 pages)">
        Imprimer (2 pages)
        </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 12 }}>
        {imageSrc ? <img src={imageSrc} alt="thumb" className="original-thumb" /> : <em>No image loaded</em>}
        </div>

        <div className="result">
        <h3 style={{ color:'#4a6fa5', marginBottom:10 }}>Résultat</h3>
        <div className="result-grid">
        <div className="preview-card">
        <div style={{ fontWeight:600, marginBottom:8, textAlign:'center' }}>Image en Pixels Gris</div>
        {/* display the original image (as-is), scaled to fit */}
        {imageSrc ? <img src={imageSrc} alt="greyscale" style={{ width:'100%', height:'auto', imageRendering:'pixelated' }} /> : <div>No preview</div>}
        </div>

        <div className="preview-card">
        <div style={{ fontWeight:600, marginBottom:8, textAlign:'center' }}>Carte de Pixels (0–9)</div>
        <div className="pixel-map-container">
        {pixelMap ? renderGrid(pixelMap) : <div>Nothing generated yet</div>}
        </div>
        </div>
        </div>
        </div>
        </div>
    );
}
