import qrcode from './vendor/qrcode.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
const QUIET_ZONE = 4;

export function buildQrMatrix(text) {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();

    const size = qr.getModuleCount();
    const matrix = [];
    for (let row = 0; row < size; row++) {
        const cells = [];
        for (let col = 0; col < size; col++) cells.push(qr.isDark(row, col));
        matrix.push(cells);
    }
    return matrix;
}

export function createQrSvg(text, label = 'Kod QR') {
    const matrix = buildQrMatrix(text);
    const total = matrix.length + QUIET_ZONE * 2;

    let path = '';
    matrix.forEach((cells, row) => {
        cells.forEach((dark, col) => {
            if (dark) path += `M${col + QUIET_ZONE},${row + QUIET_ZONE}h1v1h-1z`;
        });
    });

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.setAttribute('shape-rendering', 'crispEdges');

    const background = document.createElementNS(SVG_NS, 'rect');
    background.setAttribute('width', String(total));
    background.setAttribute('height', String(total));
    background.setAttribute('fill', '#ffffff');
    svg.appendChild(background);

    const modules = document.createElementNS(SVG_NS, 'path');
    modules.setAttribute('d', path);
    modules.setAttribute('fill', '#000000');
    svg.appendChild(modules);

    return svg;
}

export function renderQr(container, text, label) {
    container.replaceChildren(createQrSvg(text, label));
}
