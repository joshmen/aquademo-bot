from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'widget/public/demo-assets'
OUT_WEBP = ASSETS / 'lead-agent-demo-video.webp'
OUT_GIF = ASSETS / 'lead-agent-demo-video.gif'

W, H = 1280, 720
FPS_FRAMES = 42
SLIDES = [
    {
        'img': 'hero-water.png',
        'eyebrow': '1 · PÁGINA QUE VENDE',
        'title': 'El visitante entiende el servicio en segundos',
        'subtitle': 'Beneficio claro, confianza visual y CTA para iniciar conversación.',
        'badge': 'Landing comercial',
    },
    {
        'img': 'family-water.png',
        'eyebrow': '2 · AGENTE QUE CALIFICA',
        'title': 'El agente responde, pregunta y captura datos',
        'subtitle': 'Casa o negocio, zona, necesidad, intención y contacto.',
        'badge': 'Lead automático',
    },
    {
        'img': 'backoffice-dashboard.png',
        'eyebrow': '3 · BACKOFFICE EN VIVO',
        'title': 'El equipo recibe un lead listo para cerrar',
        'subtitle': 'Inbox, origen del canal, resumen y handoff humano.',
        'badge': 'Operación real',
    },
]

def font(size, bold=False):
    paths = [
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',
    ]
    for p in paths:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

F_TITLE = font(58, True)
F_SUB = font(28, False)
F_EYE = font(22, True)
F_BADGE = font(22, True)
F_SMALL = font(20, True)

def cover(img, size, scale=1.0, xoff=0, yoff=0):
    iw, ih = img.size
    sw, sh = size
    ratio = max(sw/iw, sh/ih) * scale
    nw, nh = int(iw*ratio), int(ih*ratio)
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    x = (sw - nw)//2 + xoff
    y = (sh - nh)//2 + yoff
    canvas = Image.new('RGB', size, (245,248,255))
    canvas.paste(resized, (x, y))
    return canvas

def rounded_rect(draw, xy, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)

def wrap_text(draw, text, fnt, max_width):
    words = text.split()
    lines=[]; line=''
    for w in words:
        test=(line+' '+w).strip()
        if draw.textlength(test, font=fnt) <= max_width:
            line=test
        else:
            if line: lines.append(line)
            line=w
    if line: lines.append(line)
    return lines

frames=[]
for slide_idx, s in enumerate(SLIDES):
    src = Image.open(ASSETS / s['img']).convert('RGB')
    for i in range(FPS_FRAMES):
        t = i / (FPS_FRAMES-1)
        # smooth pan/zoom
        ease = t*t*(3-2*t)
        bg = cover(src, (W,H), scale=1.08 + 0.05*ease, xoff=int((ease-0.5)*36), yoff=int((0.5-ease)*22))
        bg = bg.filter(ImageFilter.GaussianBlur(radius=0.3))
        overlay = Image.new('RGBA', (W,H), (0,0,0,0))
        od = ImageDraw.Draw(overlay)
        od.rectangle((0,0,W,H), fill=(3, 26, 62, 92))
        # blue blobs
        od.ellipse((-120, 430, 420, 930), fill=(11,99,246,110))
        od.ellipse((950, -180, 1450, 320), fill=(125,211,252,130))
        bg = Image.alpha_composite(bg.convert('RGBA'), overlay)
        d = ImageDraw.Draw(bg)
        # glass card
        rounded_rect(d, (70, 88, 780, 625), 42, fill=(255,255,255,226), outline=(207,232,255,160), width=2)
        rounded_rect(d, (110, 125, 360, 170), 22, fill=(232,245,255,255))
        d.text((132, 136), s['eyebrow'], font=F_EYE, fill=(11,99,246,255))
        y=205
        for line in wrap_text(d, s['title'], F_TITLE, 600):
            d.text((110,y), line, font=F_TITLE, fill=(6,27,58,255))
            y += 66
        y += 12
        for line in wrap_text(d, s['subtitle'], F_SUB, 575):
            d.text((110,y), line, font=F_SUB, fill=(71,85,105,255))
            y += 38
        # flow chips
        chips = ['Mensaje', 'Calificación', 'Lead listo']
        cx=110
        for c in chips:
            tw = int(d.textlength(c, font=F_SMALL)) + 34
            rounded_rect(d, (cx, 525, cx+tw, 572), 22, fill=(8,59,130,255))
            d.text((cx+17, 537), c, font=F_SMALL, fill=(255,255,255,255))
            cx += tw + 12
        # badge right
        rounded_rect(d, (895, 520, 1190, 598), 32, fill=(255,255,255,235))
        d.text((925, 548), s['badge'], font=F_BADGE, fill=(8,36,82,255))
        # progress bar
        bar_w = int(1120*((slide_idx + t + 0.001)/len(SLIDES)))
        rounded_rect(d, (80, 660, 1200, 674), 8, fill=(255,255,255,120))
        rounded_rect(d, (80, 660, 80+bar_w, 674), 8, fill=(125,211,252,255))
        frames.append(bg.convert('RGB'))

# hold last frames a bit
frames.extend([frames[-1]] * 14)
frames[0].save(OUT_WEBP, save_all=True, append_images=frames[1:], duration=90, loop=0, quality=82, method=6)
# small GIF fallback/preview
small = [f.resize((640,360), Image.Resampling.LANCZOS) for f in frames[::2]]
small[0].save(OUT_GIF, save_all=True, append_images=small[1:], duration=180, loop=0, optimize=True)
print(OUT_WEBP, OUT_WEBP.stat().st_size)
print(OUT_GIF, OUT_GIF.stat().st_size)
