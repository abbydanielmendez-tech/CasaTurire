# casa.py  Levanta la maqueta de Casa Turire a partir de las fotos del hotel (aerea frontal, anochecer, atrio, piscina).
# Es ilustrativa: volumen, techos, corredores, columnas y colores salen de las fotos; la distribucion interior esta simplificada.
# Ejes: x a la derecha, y hacia el fondo, z arriba. La fachada mira a -y. 1 unidad = 1 metro.
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix
random.seed(7)
AQUI = os.path.dirname(os.path.abspath(__file__))
V = Vector


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------- materiales
MATS = {}
FONDO = (.402, .403, .412, 1)   # lo que ve la camara mas alla del papel; igualado al papel ya iluminado
def hexa(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)

def mat(n, color, rug=.75, emi=0, grano=0, metal=0, alfa=1):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexa(color); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if emi:
        b.inputs['Emission Color'].default_value = hexa(color); b.inputs['Emission Strength'].default_value = emi
    if alfa < 1:
        b.inputs['Alpha'].default_value = alfa; m.surface_render_method = 'BLENDED'
    if grano:
        t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = grano; t.inputs['Detail'].default_value = 6
        g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], t.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .86; r.inputs['To Max'].default_value = 1.1
        x = nt.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = hexa(color)[:3]
        nt.links.new(t.outputs[0], r.inputs['Value']); nt.links.new(r.outputs[0], x.inputs['Scale']); nt.links.new(x.outputs[0], b.inputs['Base Color'])
    MATS[n] = m
    return m

def materiales():
    mat('muro', '#efe0b8', .85, grano=.7); mat('muro2', '#e2c796', .85, grano=.9); mat('blanco', '#f4eee0', .8)
    mat('techo', '#7fa58c', .5, grano=.3, metal=.1); mat('nervio', '#6b9279', .5, metal=.1)
    mat('verde', '#6fa585', .5); mat('verde2', '#4f8467', .5); mat('madera', '#7a5140', .55, grano=2.5); mat('piso', '#c9a566', .4, grano=1.2)
    mat('losa', '#d6cbb4', .85, grano=.6); mat('piedra', '#c4b79c', .9, grano=1.5); mat('tabla', '#7a4a2d', .5, grano=3)
    mat('vidrio', '#3a4642', .12); mat('cristal', '#e9b66a', .3, emi=.55); mat('agua', '#2f93b5', .06); mat('jacuzzi', '#7cc6d6', .06); mat('estanque', '#3f5a4c', .05)
    mat('hoja', '#a3b096', .8, grano=1.2); mat('hoja2', '#8b9f85', .8, grano=1.2); mat('hoja3', '#b4bda6', .8, grano=1.0); mat('tronco', '#cdc7bb', .85, grano=2); mat('cesped', '#b7c39a', .95, grano=.5)
    mat('sombra', '#6d7f68', .95); mat('hojavidrio', '#f3d9a4', .1, alfa=.22); mat('tela', '#f3efe6', .9); mat('rojo', '#a33a3a', .8); mat('flor', '#cf8468', .8); mat('oro', '#ff9a12', .9, emi=.62); mat('luz', '#ffb765', .4, emi=3.5); mat('sombrilla', '#7fae9a', .8)
    m = mat('papel', '#d3d4d7', .95); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(AQUI, 'plano.png')); im.extension = 'EXTEND'; im.image.colorspace_settings.name = 'Non-Color'
    g = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 200, 1 / 200, 1); mp.inputs['Location'].default_value = (.5, .5, 0)
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = hexa('#4a505c'); x.inputs[7].default_value = hexa('#95979c')
    nt.links.new(g.outputs['Position'], mp.inputs[0]); nt.links.new(mp.outputs[0], im.inputs[0]); nt.links.new(im.outputs[0], x.inputs[0]); nt.links.new(x.outputs[2], b.inputs['Base Color'])
    cd = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs['From Min'].default_value = 95; mr.inputs['From Max'].default_value = 230
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = FONDO; mx = nt.nodes.new('ShaderNodeMixShader'); sa = nt.nodes['Material Output']   # bruma: el papel se funde con el fondo
    nt.links.new(cd.outputs['View Distance'], mr.inputs['Value']); nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], sa.inputs['Surface'])


# ---------------------------------------------------------------- constructor: junta todo por capa y material
class Obra:
    def __init__(s): s.b = {}
    def _(s, capa, m): return s.b.setdefault((capa, m), ([], []))
    def malla(s, capa, m, vs, fs):
        v, f = s._(capa, m); k = len(v); v += [tuple(p) for p in vs]; f += [tuple(i + k for i in q) for q in fs]
    def caja(s, capa, m, x0, x1, y0, y1, z0, z1, giro=None):
        vs = [V((x, y, z)) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
        if giro:
            c, a = V(giro[0]), giro[1]; r = Matrix.Rotation(a, 3, 'Z'); vs = [c + r @ (p - c) for p in vs]
        s.malla(capa, m, vs, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)])
    def viga(s, capa, m, a, b, an, al):
        a, b = V(a), V(b); d = (b - a).normalized(); l = d.cross(V((0, 0, 1))).normalized() * an / 2; u = l.normalized().cross(d) * al / 2
        s.malla(capa, m, [p + i * l + j * u for p in (a, b) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    def tubo(s, capa, m, x, y, z0, z1, r, n=14, r1=None):
        r1 = r if r1 is None else r1
        vs = [(x + q * math.cos(6.2832 * i / n), y + q * math.sin(6.2832 * i / n), z) for z, q in ((z0, r), (z1, r1)) for i in range(n)]
        s.malla(capa, m, vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))])
    def disco(s, capa, m, pts, z0, z1):
        n = len(pts); s.malla(capa, m, [(x, y, z) for z in (z0, z1) for x, y in pts], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))])
    def agua(s, capa, m, pts, z, x0): s.disco(capa, m, pts, z - .05, z)
    def techo(s, capa, a, b, c, d, paso=.62, grueso=.13, m='techo'):
        # a-b es el alero, d-c la cumbre; nervios de lamina entre los dos
        a, b, c, d = map(V, (a, b, c, d)); n = (b - a).cross(d - a).normalized(); n = n if n.z > 0 else -n
        s.malla(capa, m, [p + q for q in (V(), n * grueso) for p in (a, b, c, d)], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
        k = max(1, int((b - a).length / paso))
        for i in range(k + 1):
            t = i / k; p, q = a.lerp(b, t) + n * (grueso + .03), d.lerp(c, t) + n * (grueso + .03)
            if (q - p).length > .3: s.viga(capa, 'nervio', p, q, .05, .07)
        s.viga(capa, 'nervio', a + n * grueso * .4, b + n * grueso * .4, .16, .2)
    def baranda(s, capa, a, b, z, h=1.0, paso=.17):
        a, b = V((*a, z)), V((*b, z)); L = (b - a).length; u = V((0, 0, 1))
        s.viga(capa, 'verde', a + u * h, b + u * h, .09, .07); s.viga(capa, 'verde', a + u * .12, b + u * .12, .06, .06); n = max(1, int(L / paso))
        for i in range(n + 1): s.viga2(capa, 'verde', a.lerp(b, i / n) + u * .1, h - .1, .035)
    def viga2(s, capa, m, p, h, g): s.caja(capa, m, p.x - g / 2, p.x + g / 2, p.y - g / 2, p.y + g / 2, p.z, p.z + h)
    def muro(s, capa, m, base, dx, w, h, grueso, huecos=(), perfil=None):
        # muro plano con huecos: base = esquina inferior, dx = direccion horizontal
        cu = bpy.data.curves.new('m', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = grueso / 2
        for pts in [perfil or [(0, 0), (w, 0), (w, h), (0, h)]] + list(huecos):
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
            for p, q in zip(sp.points, pts): p.co = (q[0], q[1], 0, 1)
        o = bpy.data.objects.new('m', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh()
        dx = V((*dx, 0)).normalized(); n = dx.cross(V((0, 0, 1))); B = V(base)
        s.malla(capa, m, [B + dx * v.co.x + V((0, 0, v.co.y)) + n * v.co.z for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); bpy.data.objects.remove(o)
    def cerrar(s, padres):
        for (capa, m), (v, f) in s.b.items():
            me = bpy.data.meshes.new(f'{capa}-{m}'); me.from_pydata(v, [], f); me.materials.append(MATS[m]); me.validate()
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(o); o.parent = padres.get(capa)


def arco(cx, w, z0, zi, zc, n=18):
    "hueco con arco rebajado: ancho w, desde z0, arranque zi, clave zc"
    pts = [(cx - w / 2, z0), (cx + w / 2, z0)]
    return pts + [(cx + w / 2 * math.cos(math.pi * i / n), zi + (zc - zi) * math.sin(math.pi * i / n)) for i in range(n + 1)]
rect = lambda x0, x1, z0, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def marco(o, capa, base, dx, w, z0, zi, zc, hojas=4, abierto=False, luz=True, contra=True, filas=4):
    "puerta o ventana verde con montante de arco, como las del hotel. base = centro inferior"
    dx = V((*dx, 0)).normalized(); n = dx.cross(V((0, 0, 1))); B = V(base); P = lambda x, z, k=0: B + dx * x + V((0, 0, z)) + n * k; e = .13
    pa = [(w / 2 * math.cos(math.pi * i / 16), zi + (zc - zi) * math.sin(math.pi * i / 16)) for i in range(17)]
    for (x0, a), (x1, b) in zip(pa, pa[1:]): o.viga(capa, 'verde', P(x0, a), P(x1, b), .26, e)
    for sx in (-1, 1): o.viga(capa, 'verde', P(sx * w / 2, z0), P(sx * w / 2, zi), e, .26)
    o.viga(capa, 'verde', P(-w / 2, zi), P(w / 2, zi), .2, e)
    for k in (.33, .62):
        q = [(x * k, zi + (z - zi) * k) for x, z in pa]
        for (x0, a), (x1, b) in zip(q, q[1:]): o.viga(capa, 'verde', P(x0, a), P(x1, b), .06, .05)
    for i in range(1, 8):
        a = math.pi * i / 8; o.viga(capa, 'verde', P(0, zi), P(w / 2 * math.cos(a), zi + (zc - zi) * math.sin(a)), .05, .05)
    if contra:
        for sx in (-1, 1):
            x0 = sx * (w / 2 + .1); x1 = sx * (w / 2 + .1 + w * .22)
            for q in range(int((zi - z0) / .16)): o.viga(capa, 'verde', P(x0, z0 + .1 + q * .16, .1), P(x1, z0 + .1 + q * .16, .1), .05, .1)
            for x in (x0, x1): o.viga(capa, 'verde', P(x, z0, .1), P(x, zi, .1), .07, .07)
    if not abierto:
        for i in range(1, hojas): o.viga(capa, 'verde', P(-w / 2 + w * i / hojas, z0), P(-w / 2 + w * i / hojas, zi), .09, .1)
        for j in range(filas + 1): z = z0 + .1 + (zi - z0 - .1) * j / filas; o.viga(capa, 'verde', P(-w / 2, z), P(w / 2, z), .07, .06)
        for x in [(-.5 + (i + .5) / hojas) * w for i in range(hojas)]: o.viga(capa, 'verde', P(x, z0), P(x, zi), .03, .04)
        vs = [P(-w / 2, z0, -.06), P(w / 2, z0, -.06)] + [P(x, z, -.06) for x, z in pa]; o.malla(capa, 'cristal' if luz else 'vidrio', vs, [tuple(range(len(vs)))])


# ---------------------------------------------------------------- medidas generales
W, F = 11.0, 26.0          # medio ancho y fondo del cuerpo
C = 3.2                    # ancho del corredor
Z1, Z2, Z3 = 1.0, 4.45, 7.7  # piso bajo, piso alto, arranque de techos
AT = 4.5                   # medio ancho del atrio

def casa():
    o = Obra()
    # --- zocalo, piso y gradas
    o.caja('base', 'losa', -W - C, W + C, -C, F + C, 0, Z1 - .12); o.caja('base', 'piso', -W - C + .1, W + C - .1, -C + .1, F + C - .1, Z1 - .12, Z1)
    o.caja('base', 'losa', -3.6, 3.6, -C - 1.5, -C, 0, Z1 - .12); o.caja('base', 'piso', -3.5, 3.5, -C - 1.4, -C, Z1 - .12, Z1)
    for i in range(5): o.caja('base', 'piedra', -1.9, 1.9, -C - 1.5 - .42 * (i + 1), -C - 1.5 - .42 * i, 0, Z1 - .19 * (i + 1) + .02)
    for sx in (-1, 1):
        o.caja('base', 'blanco', sx * 2.35 - .4, sx * 2.35 + .4, -C - 3.9, -C - 1.5, 0, .75); o.caja('base', 'blanco', sx * 2.35 - .5, sx * 2.35 + .5, -C - 4.0, -C - 3.1, 0, 1.05); o.caja('base', 'piedra', sx * 2.35 - .58, sx * 2.35 + .58, -C - 4.08, -C - 3.02, 1.05, 1.14)
        o.caja('base', 'luz', sx * 2.35 - .14, sx * 2.35 + .14, -C - 3.7, -C - 3.42, 1.14, 1.5)
    # --- dos plantas: muros con huecos
    def planta(capa, z, h, sup):
        fr = [(-7.7, 2.7), (0, 3.0), (7.7, 2.7)]
        zi, zc = 2.2, 2.85
        hue = lambda cs: [arco(c + W, w, .02, zi, zc) for c, w in cs]
        o.muro(capa, 'muro', (-W, 0, z), (1, 0), 2 * W, h, .3, hue(fr))
        for c, w in fr: marco(o, capa, (c, 0, z), (1, 0), w, .02, zi, zc, abierto=(c == 0 and not sup))
        o.muro(capa, 'muro', (-W, F, z), (1, 0), 2 * W, h, .3, hue(fr))
        for c, w in fr: marco(o, capa, (c, F, z), (-1, 0), w, .02, zi, zc)
        ls = [3.2, 8.1, 13, 17.9, 22.8]
        for sx in (-1, 1):
            hs = [arco(c, 2.1, .02 if sup or i % 2 == 0 else .8, zi, zc) for i, c in enumerate(ls)]
            o.muro(capa, 'muro', (sx * W, 0, z), (0, 1), F, h, .3, hs)
            for i, c in enumerate(ls): marco(o, capa, (sx * W, c, z), (0, sx), 2.1, .02 if sup or i % 2 == 0 else .8, zi, zc, hojas=2, luz=i % 2 == 0)
            # muro del atrio, con las puertas de las habitaciones
            o.muro(capa, 'muro2' if not sup else 'muro', (sx * AT * (1.32 if sup else 1), 0, z), (0, 1), F, h, .2, [rect(c - .55, c + .55, .02, 2.3) for c in ls])
            xx = sx * AT * (1.32 if sup else 1)
            for c in ls: o.caja(capa, 'verde2', xx - .06, xx + .06, c - .55, c + .55, z, z + 2.3); o.caja(capa, 'verde', xx - .13, xx + .13, c - .66, c + .66, z + 2.3, z + 2.42)
            for y in (5.65, 10.55, 15.45, 20.35): o.caja(capa, 'muro2', min(sx * W, xx), max(sx * W, xx), y - .08, y + .08, z, z + h - .02)
        # camas y mesas: apenas lo justo para que el corte se lea
        for sx in (-1, 1):
            for i, c in enumerate(ls):
                x = sx * (W - 2.0)
                if not sup and sx < 0 and i in (1, 2, 3):
                    for a in (-1.3, 1.3):
                        o.tubo(capa, 'tela', x + a, c, z + .7, z + .76, .62, 20); o.tubo(capa, 'madera', x + a, c, z, z + .7, .07)
                        for k in range(4): q = k * math.pi / 2 + .78; o.caja(capa, 'madera', x + a + math.cos(q) - .2, x + a + math.cos(q) + .2, c + math.sin(q) - .2, c + math.sin(q) + .2, z, z + .46)
                    continue
                o.caja(capa, 'madera', x - 1.05, x + 1.05, c - .95, c + .95, z + .1, z + .32); o.caja(capa, 'tela', x - 1.02, x + 1.02, c - .92, c + .92, z + .32, z + .62)
                t = ('rojo', 'verde', 'muro2', 'flor')[(i + (sx > 0)) % 4]; o.caja(capa, t, x - sx * 1.05 - .28, x - sx * 1.05 + .62 * (1 if sx < 0 else .4), c - .94, c + .94, z + .33, z + .645)
                for a in (-.45, .45): o.caja(capa, 'blanco', x + sx * .72 - .22, x + sx * .72 + .22, c + a - .34, c + a + .34, z + .62, z + .78)
                o.caja(capa, 'madera', x + sx * 1.08 - .05, x + sx * 1.08 + .05, c - 1.05, c + 1.05, z, z + 1.25)
    planta('baja', Z1, Z2 - Z1 - .25, False); planta('alta', Z2, Z3 - Z2, True)
    # --- entrepiso: losa del corredor alto y pasillo del atrio
    g = .25
    for x0, x1, y0, y1 in ((-W - C, W + C, -C, 0), (-W - C, W + C, F, F + C), (-W - C, -W, 0, F), (W, W + C, 0, F), (-W, -AT + .1, 0, F), (AT - .1, W, 0, F), (-AT, AT, 0, 2.2), (-AT, AT, F - 2.2, F), (-3.6, 3.6, -C - 1.5, -C)):
        o.caja('alta', 'blanco', x0, x1, y0, y1, Z2 - g, Z2 - .05); o.caja('alta', 'tabla', x0 + .04, x1 - .04, y0 + .04, y1 - .04, Z2 - .05, Z2)
    # --- barandas verdes de los dos corredores y del atrio
    for capa, z in (('baja', Z1), ('alta', Z2)):
        X, Y0, Y1 = W + C - .16, -C + .16, F + C - .16
        cen = [((-3.4, Y0), (-3.4, -C - 1.34)), ((3.4, Y0), (3.4, -C - 1.34))]
        fr = [((-3.4, -C - 1.34), (3.4, -C - 1.34))] if capa == 'alta' else [((-3.4, -C - 1.34), (-2.0, -C - 1.34)), ((2.0, -C - 1.34), (3.4, -C - 1.34))]
        for a, b in [((-X, Y0), (-3.4, Y0)), ((3.4, Y0), (X, Y0)), ((-X, Y1), (X, Y1)), ((-X, Y0), (-X, Y1)), ((X, Y0), (X, Y1))] + cen + fr: o.baranda(capa, a, b, z)
    for a, b in [((-AT, 2.2), (-AT, F - 2.2)), ((AT, 2.2), (AT, F - 2.2)), ((-AT, 2.2), (AT, 2.2)), ((-AT, F - 2.2), (AT, F - 2.2))]: o.baranda('alta', a, b, Z2)
    # --- columnas de madera, de dos en dos, sobre pedestales
    X = W + C - .35
    pos = [(x, -C + .35) for x in (-X, -8.6, 8.6, X)] + [(sx * 3.2, -C - 1.15) for sx in (-1, 1)] + [(x, F + C - .35) for x in (-X, -8.6, -3.2, 3.2, 8.6, X)] + [(sx * X, y) for sx in (-1, 1) for y in (4.6, 9.6, 14.6, 19.6, 24.4)]
    for x, y in pos:
        o.caja('baja', 'blanco', x - .5, x + .5, y - .34, y + .34, Z1, Z1 + 1.05); o.caja('baja', 'piedra', x - .58, x + .58, y - .42, y + .42, Z1 + 1.05, Z1 + 1.16)
        lat = abs(abs(x) - X) < .01 and 0 < y < F
        for k in (-.24, .24):
            a, b = (0, k) if lat else (k, 0)
            o.tubo('baja', 'madera', x + a, y + b, Z1 + 1.1, Z2 - g, .13); o.tubo('alta', 'madera', x + a, y + b, Z2, Z3 - .55, .13)
        o.caja('alta', 'madera', x - .55, x + .55, y - .2, y + .2, Z3 - .72, Z3 - .5)
    # --- apliques de luz
    for capa, z in (('baja', Z1), ('alta', Z2)):
        for x in (-4.4, 4.4, -10.2, 10.2): o.caja(capa, 'luz', x - .1, x + .1, -.36, -.16, z + 1.85, z + 2.1)
    # --- techo del corredor: faldon verde a los cuatro lados, con las vigas a la vista
    E, zb, za = W + C + 1.1, Z3 - .5, Z3 + .55
    yf, yb = -C - 1.1, F + C + 1.1
    A = [(-E, yf, zb), (E, yf, zb), (E, yb, zb), (-E, yb, zb)]; I = [(-W, 0, za), (W, 0, za), (W, F, za), (-W, F, za)]
    for i in range(4): o.techo('techo', A[i], A[(i + 1) % 4], I[(i + 1) % 4], I[i])
    o.techo('techo', (-4.9, yf - 1.5, zb - .1), (4.9, yf - 1.5, zb - .1), (4.3, -.2, za + .22), (-4.3, -.2, za + .22))
    for i in range(27): x = -E + .5 + i * (2 * E - 1) / 26; o.viga('techo', 'madera', (x, yf + .1, zb - .12), (max(-W, min(W, x)), 0, za - .14), .1, .16); o.viga('techo', 'madera', (x, yb - .1, zb - .12), (max(-W, min(W, x)), F, za - .14), .1, .16)
    for i in range(28): y = yf + .5 + i * (yb - yf - 1) / 27; [o.viga('techo', 'madera', (sx * (E - .1), y, zb - .12), (sx * W, max(0, min(F, y)), za - .14), .1, .16) for sx in (-1, 1)]
    # --- alas: faldones laterales que suben hacia el atrio
    zl, zh = Z3 + .75, Z3 + 2.2
    for sx in (-1, 1):
        o.techo('techo', (sx * (W + .5), -.5, zl - .1), (sx * (W + .5), F + .5, zl - .1), (sx * AT, F + .5, zh), (sx * AT, -.5, zh))
        for y in (0, F): o.muro('techo', 'muro', (sx * W, y, Z3), (-sx, 0), W - AT, 1, .28, perfil=[(0, 0), (W - AT, 0), (W - AT, zh - Z3), (0, zl - Z3 - .05)])
        o.caja('techo', 'muro', sx * W - .14, sx * W + .14, 0, F, Z3, zl - .1)
    # --- cuerpo alto: Master Suite al frente y linterna del atrio detras
    H = Z3 + 3.75; pk = H + 1.35; b = 2.9; ya = -1.15
    o.muro('techo', 'muro', (-b, ya, Z3 + .2), (1, 0), 2 * b, 3, .26, [arco(b, 3.3, .95, 2.35, 2.95)], perfil=[(0, 0), (2 * b, 0), (2 * b, H - Z3 - .2 + .15), (b, pk - Z3 - .2), (0, H - Z3 - .2 + .15)])
    marco(o, 'techo', (0, ya, Z3 + .2), (1, 0), 3.3, .95, 2.35, 2.95, hojas=5, filas=4); lc = math.hypot(AT - b, 1.6)
    for sx in (-1, 1):
        a, q = (sx * b, ya), (sx * AT, ya + 1.6); p0, p1 = (a, q) if sx > 0 else (q, a); d = (p1[0] - p0[0], p1[1] - p0[1])
        o.muro('techo', 'muro', (*p0, Z3 + .2), d, lc, H - Z3 - .1, .26, [rect(lc / 2 - .42, lc / 2 + .42, 1.55, 2.45)])
        m = V(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0)); u = V((*d, 0)).normalized(); r = V((u.y, -u.x, 0))
        for k in (-.42, 0, .42): o.viga('techo', 'verde', m + u * k + V((0, 0, Z3 + 1.75)), m + u * k + V((0, 0, Z3 + 2.65)), .07, .2)
        for z in (1.75, 2.2, 2.65): o.viga('techo', 'verde', m - u * .45 + V((0, 0, Z3 + z)), m + u * .45 + V((0, 0, Z3 + z)), .2, .07)
        w = [m + u * k + V((0, 0, Z3 + z)) for k, z in ((-.42, 1.75), (.42, 1.75), (.42, 2.65), (-.42, 2.65))]; o.malla('techo', 'cristal', w, [(0, 1, 2, 3)])
        o.muro('techo', 'muro', (sx * AT, ya + 1.6, Z3), (0, 1), F - ya - 1.6, H - Z3 + .1, .24, [rect(c - .3, c + .3, 2.75, 3.35) for c in [3 + 2.35 * i for i in range(10)]])
        for c in [3 + 2.35 * i for i in range(10)]: o.caja('techo', 'vidrio', sx * AT - .04, sx * AT + .04, c + ya + 1.3, c + ya + 1.9, Z3 + 2.75, Z3 + 3.35)
        ov = 1.25; k = (pk - H) / AT; o.techo('techo', (sx * (AT + ov), ya - 1.3, H - ov * k + .1), (sx * (AT + ov), F + 1, H - ov * k + .1), (0, F + 1, pk + .1), (0, ya - 1.3, pk + .1))
        for i in range(24): y = ya - 1.1 + i * (F + 1.9 - ya) / 23; o.viga('techo', 'madera', (sx * (AT + ov - .1), y, H - ov * k), (0, y, pk), .09, .14)
    o.muro('techo', 'muro', (-AT, F, Z3), (1, 0), 2 * AT, 3, .24, perfil=[(0, 0), (2 * AT, 0), (2 * AT, H - Z3), (AT, pk - Z3), (0, H - Z3)])
    o.viga('techo', 'nervio', (0, ya - 1.3, pk + .26), (0, F + 1, pk + .26), .3, .12); o.baranda('techo', (-3.1, ya - 1.0), (3.1, ya - 1.0), Z3 + .72, .8)
    # --- atrio: piso de mosaico, maceta central, mesas
    o.caja('base', 'losa', -AT + .3, AT - .3, 3.2, F - 3.2, Z1, Z1 + .03)
    for x0, x1, y0, y1 in ((-AT + .3, -AT + .55, 3.2, F - 3.2), (AT - .55, AT - .3, 3.2, F - 3.2), (-AT + .3, AT - .3, 3.2, 3.45), (-AT + .3, AT - .3, F - 3.45, F - 3.2)): o.caja('base', 'verde2', x0, x1, y0, y1, Z1 + .03, Z1 + .045)
    o.tubo('base', 'flor', 0, 12.5, Z1, Z1 + .95, .55, 20, .78); o.tubo('base', 'madera', 0, 12.5, Z1 + .9, Z1 + 3.0, .1, 8, .06)
    for x, y in ((-2.3, 7.5), (2.3, 7.5), (-2.4, 16.8), (2.4, 16.8), (0, 20.6)):
        o.tubo('base', 'tela', x, y, Z1 + .72, Z1 + .77, .6, 22); o.tubo('base', 'verde2', x, y, Z1, Z1 + .72, .05, 8)
        for k in range(4): q = k * math.pi / 2 + .6; o.caja('base', 'verde', x + 1.0 * math.cos(q) - .22, x + 1.0 * math.cos(q) + .22, y + math.sin(q) - .22, y + math.sin(q) + .22, Z1, Z1 + .48)
    # --- terraza de la piscina
    bez = lambda p0, p1, p2, p3, n: [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b_ + 3 * (1 - t) * t * t * c_ + t ** 3 * d_ for a, b_, c_, d_ in zip(p0, p1, p2, p3)) for t in [i / n for i in range(n)]]
    cx, cy = -26, 12
    pil = bez((-6, -1), (-6.4, -5.2), (-1.6, -5.4), (0, -4.2), 16) + bez((0, -4.2), (2.4, -5.6), (6.6, -4.6), (6.4, .4), 16) + bez((6.4, .4), (6.2, 4.4), (2.4, 4.6), (.6, 3.0), 16) + bez((.6, 3.0), (-1.4, 1.8), (-5.6, 3.6), (-6, -1), 16)
    pil = [(cx + x, cy + y) for x, y in pil]; esc = lambda k: [(cx + (x - cx) * k, cy + (y - cy) * k) for x, y in pil]
    ter = [(-14.2, -1.5), (-14.2, 27)] + [(cx + 14 * math.cos(math.radians(a)), cy + 14 * math.sin(math.radians(a))) for a in range(75, 226, 6)] + [(-34, -1.5)]
    o.disco('base', 'losa', ter, .0, .22); o.disco('base', 'blanco', esc(1.09), .22, .30); o.disco('base', 'agua', pil, .30, .325)
    jac = [(cx - 1.2 + 1.7 * math.cos(a * .2618), cy + 5.1 + 1.25 * math.sin(a * .2618)) for a in range(24)]; o.disco('base', 'blanco', [(cx - 1.2 + (x - cx + 1.2) * 1.2, cy + 5.1 + (y - cy - 5.1) * 1.24) for x, y in jac], .22, .36); o.disco('base', 'jacuzzi', jac, .36, .38)
    for i in range(17):
        a = math.radians(70 + i * 9.4); c_, s_ = math.cos(a), math.sin(a)
        for r in (11.6, 13.6): o.caja('base', 'madera', cx + r * c_ - .12, cx + r * c_ + .12, cy + r * s_ - .12, cy + r * s_ + .12, .2, 2.75)
        o.viga('base', 'madera', (cx + 11.0 * c_, cy + 11.0 * s_, 2.95), (cx + 14.2 * c_, cy + 14.2 * s_, 2.95), .14, .2)
        if i < 16:
            a2 = math.radians(70 + (i + 1) * 9.4)
            for r in (11.6, 13.6): o.viga('base', 'madera', (cx + r * c_, cy + r * s_, 2.78), (cx + r * math.cos(a2), cy + r * math.sin(a2), 2.78), .14, .18)
    for i, a in enumerate((98, 116, 134, 152)):
        a = math.radians(a); x, y = cx + 9.4 * math.cos(a), cy + 9.4 * math.sin(a); t = a - math.pi / 2
        o.caja('base', 'madera', x - .36, x + .36, y - 1.0, y + 1.0, .42, .5, ((x, y, 0), t)); o.caja('base', 'sombrilla', x - .33, x + .33, y - .95, y + .95, .5, .6, ((x, y, 0), t))
    for x, y in ((-33.6, 6), (-18.2, 19.5), (-18, 3.4)):
        o.tubo('base', 'madera', x, y, .2, 2.75, .05, 8); o.tubo('base', 'sombrilla', x, y, 2.3, 2.95, 1.75, 8, .06); o.tubo('base', 'madera', x, y, .85, .92, .7, 18)
        for k in range(4): q = k * math.pi / 2 + .5; o.caja('base', 'madera', x + 1.15 * math.cos(q) - .24, x + 1.15 * math.cos(q) + .24, y + 1.15 * math.sin(q) - .24, y + 1.15 * math.sin(q) + .24, .22, .68)
    # --- entrada techada de la derecha
    for x in (17.2, 22.8):
        for y in (9, 15): o.caja('base', 'verde2', x - .1, x + .1, y - .1, y + .1, 0, 3.0)
    for a, c in (((16.4, 8.2, 2.9), (16.4, 15.8, 2.9)), ((23.6, 15.8, 2.9), (23.6, 8.2, 2.9))): o.techo('base', a, c, (20, c[1], 3.9), (20, a[1], 3.9), .5, .08)
    # --- estanque
    circ = lambda x, y, r, n=40: [(x + r * math.cos(6.2832 * i / n), y + r * math.sin(6.2832 * i / n)) for i in range(n)]
    o.disco('base', 'piedra', circ(0, -26.5, 4.1), 0, .16); o.disco('base', 'estanque', circ(0, -26.5, 3.7), .16, .18)
    # --- capas: cada una cuelga de un vacio para poder subirla y bajarla
    pad = {}
    for c_ in ('base', 'baja', 'alta', 'techo'): e = bpy.data.objects.new('capa-' + c_, None); bpy.context.scene.collection.objects.link(e); pad[c_] = e
    o.cerrar(pad); puertas(pad['baja']); return pad


def puertas(padre):
    "las dos hojas de la entrada, con bisagra, para abrirlas en la animacion"
    for sx in (-1, 1):
        o = Obra(); w, h = 1.4, 2.12; e = bpy.data.objects.new(f'hoja{sx}', None); bpy.context.scene.collection.objects.link(e); e.parent = padre; e.location = (sx * 1.42, 0, Z1 + .03)
        f = lambda a, b: (min(-sx * a, -sx * b), max(-sx * a, -sx * b))
        for a, b in ((0, .16), (w - .16, w)): o.caja('h', 'verde', *f(a, b), -.05, .05, 0, h)
        for z in (0, .52, 1.04, 1.56, h - .12): o.caja('h', 'verde', *f(.16, w - .16), -.05, .05, z, z + .14)
        o.caja('h', 'hojavidrio', *f(.16, w - .16), -.012, .012, .1, h - .05); o.cerrar({'h': e})


# ---------------------------------------------------------------- vegetacion
def nuevo(n, vs, fs, ms, idx=None, liso=False):
    me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs); [me.materials.append(MATS[m]) for m in ms]
    if idx: me.polygons.foreach_set('material_index', idx)
    if liso: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update(); return me

def palma(n, alto, hojas, largo, r=.27, real=True):
    vs, fs, ix = [], [], []
    def anillos(q, m):
        k0 = len(vs); N = 12
        for z, rr, x in q: vs.extend((x + rr * math.cos(6.2832 * i / N), rr * math.sin(6.2832 * i / N), z) for i in range(N))
        for j in range(len(q) - 1):
            for i in range(N): fs.append((k0 + j * N + i, k0 + j * N + (i + 1) % N, k0 + (j + 1) * N + (i + 1) % N, k0 + (j + 1) * N + i)); ix.append(m)
    c = 0 if real else .5
    anillos([(0, r * 1.35, 0), (.5, r * 1.1, 0), (alto * .45, r * (1.12 if real else .8), c * .3), (alto * .83, r * .78, c)], 0); anillos([(alto * .83, r * .72, c), (alto * .93, r * .62, c), (alto, r * .3, c)], 1)
    for h in range(hojas):
        a = h * 2.39996 + random.random() * .3; el = math.radians(random.uniform(-6, 78)); L = largo * random.uniform(.88, 1.08); d = V((math.cos(a), math.sin(a), 0)); l = V((-d.y, d.x, 0))
        S = 18; eje = []; p = V((c, 0, alto - .15)); t = el
        for i in range(S + 1): eje.append((p.copy(), t)); p += (d * math.cos(t) + V((0, 0, 1)) * math.sin(t)) * L / S; t -= .062 + .13 * (i / S) * (1.1 if real else 1.0)
        for i in range(S):
            (p0, t0), (p1, _) = eje[i], eje[i + 1]; k = len(vs); g = .035; vs.extend((p0 + l * g, p0 - l * g, p1 - l * g, p1 + l * g)); fs.append((k, k + 1, k + 2, k + 3)); ix.append(1)
            if i < 2: continue
            e = L * .3 * math.sin(math.pi * min(1, .12 + i / S * .95)) ** .7
            for q in range(2):
                b0 = p0.lerp(p1, q / 2); b1 = p0.lerp(p1, q / 2 + .36)
                for s in (-1, 1):
                    pu = b0 + (l * s * .82 + (d * math.cos(t0) + V((0, 0, 1)) * math.sin(t0)) * .5) * e + V((0, 0, -e * (.34 + .3 * random.random()))); k = len(vs); vs.extend((b0, b1, pu)); fs.append((k, k + 1, k + 2)); ix.append(1 + (h % 3 == 0))
    return nuevo(n, vs, fs, ['tronco', 'hoja2', 'hoja'], ix)

def bola(n, r, m, bultos=.22, sub=4, sem=0, hojas=2600, tam=.075, peinada=False):
    "copa: nucleo oscuro y miles de hojitas orientadas hacia afuera, como el follaje de una maqueta"
    from mathutils import noise
    rd = random.Random(sem + 1); otra = {'hoja': 'hoja3', 'hoja2': 'hoja', 'hoja3': 'hoja', 'flor': 'hoja2'}[m]
    F_ = lambda q: 1 + bultos * (noise.noise(q * 2.2 + V((sem, 0, 0))) + .55 * noise.noise(q * 6 + V((sem, 3, 0))))
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); vs, fs, ix = [], [], []
    for v in bm.verts: v.co *= F_(v.co.normalized()) * .9
    bm.verts.index_update(); vs = [tuple(v.co) for v in bm.verts]; fs = [tuple(v.index for v in f.verts) for f in bm.faces]; ix = [2] * len(fs); bm.free()
    for i in range(hojas):
        z = 1 - 2 * (i + .5) / hojas; a = i * 2.39996; k = math.sqrt(1 - z * z); q = V((k * math.cos(a), k * math.sin(a), z))
        if z < -.75: continue
        p = q * F_(q) * (rd.uniform(.97, 1.0) if peinada else rd.uniform(.88, 1.09)); t = V((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0, 1))); d = (q * (.25 if peinada else .7) + t.normalized()).normalized(); l = d.cross(q + t * .35).normalized(); e = tam * rd.uniform(.7, 1.35); j = len(vs)
        vs += [tuple(p), tuple(p + d * e * .55 + l * e * .34), tuple(p + d * e * 1.15), tuple(p + d * e * .55 - l * e * .34)]; fs.append((j, j + 1, j + 2, j + 3)); ix.append(0 if rd.random() < .68 else 1)
    return nuevo(n, [tuple(c * r for c in v) for v in vs], fs, [m, otra, 'sombra'], ix)

def poner(me, x, y, z=0, e=1, g=None, padre=None):
    o = bpy.data.objects.new(me.name, me); o.location = (x, y, z); o.scale = (e, e, e) if isinstance(e, (int, float)) else e; o.rotation_euler = (random.uniform(-.03, .03), random.uniform(-.03, .03), random.random() * 6.28 if g is None else g)
    bpy.context.scene.collection.objects.link(o); o.parent = padre; return o

def camino(t, o=0):
    "eje de los dos ramales que rodean el jardin; mismos puntos que plano.py"
    a, b, c, e = (o, -66), (o + 1, -50), (24 + o * .5, -34), (25 + o, -6); return tuple((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * q + 3 * (1 - t) * t * t * r + t ** 3 * s for p, q, r, s in zip(a, b, c, e))

def jardin(base):
    R = [palma(f'real{i}', a, 17, 4.6) for i, a in enumerate((12.5, 13.6, 11.6))]; B = [palma(f'baja{i}', a, 14, 2.7, .13, False) for i, a in enumerate((5.4, 6.4, 4.4))]
    A = [bola(f'copa{i}', 1, m, .3, 4, i * 5, 3600, .075) for i, m in enumerate(('hoja', 'hoja2', 'hoja3'))]; M = [bola(f'mata{i}', 1, m, .4, 3, 20 + i, 900, .19) for i, m in enumerate(('hoja', 'hoja2', 'hoja3', 'flor'))]
    for i in range(9):                                      # avenida
        for sx in (-1, 1): poner(R[i % 3], sx * 6.4, -70 - i * 7.6, 0, random.uniform(.94, 1.06))
    for i in range(6):                                      # ramales
        for sx in (-1, 1): x, y = camino(.12 + i * .17, 5.4); poner(R[(i + 1) % 3], sx * x, y, 0, random.uniform(.92, 1.05))
    for x, y, k in ((-6.4, -6.6, 0), (-10.8, -6.2, 1), (-14.6, -6.4, 2), (6.2, -6.4, 1), (9.4, -6.8, 2), (12.6, -6.2, 0), (15.9, -5.0, 1), (-17.4, -3.8, 0), (-16.4, 22, 1), (-34, 1.4, 0), (-20.3, 8.6, 2)): poner(B[k], x, y, .1, random.uniform(.92, 1.12))
    for x in [q * .95 for q in range(-16, 17)]:             # matas al pie del corredor
        if abs(x) > 3.3: e = random.uniform(.55, 1.05); poner(M[random.randrange(3)], x, -4.9 - random.random() * .9, e * .4, (e, e, e * .85));
        if abs(x) > 3.6 and random.random() < .45: e = random.uniform(.25, .4); poner(M[3], x + .3, -6.4 - random.random() * .5, e * .5, e)
    for y in range(-2, 30, 2):
        if not 7 < y < 17: e = random.uniform(.6, 1.0); poner(M[y // 2 % 3], 15.6 + random.random() * .5, y, e * .4, (e, e, e * .85))
    for i in range(26):                                     # matas alrededor del estanque
        a = i / 26 * 6.2832
        if abs(a - 1.5708) > .28: e = random.uniform(.5, .95); poner(M[3 if i % 6 == 0 else i % 3], 5.5 * math.cos(a), -26.5 + 5.5 * math.sin(a), e * .4, (e, e, e * .75))
    b = poner(bola('recortado', 1, 'hoja3', .05, 5, 2, 9000, .035, True), 31.5, 4, 3.4, (4.0, 4.0, 3.0)); poner(R[0], 31.5, 4, -12.2, (.9, .9, 1)).data = nuevo('pie', [(.3 * math.cos(i), .3 * math.sin(i), z) for z in (12.2, 15) for i in range(6)], [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], ['tronco'])
    def arbol(x, y, h, r, k):
        for j in range(5): a = j * 1.2566 + k; q = r * .55 * (j > 0); e = r * random.uniform(.55, .8); poner(A[(k + j) % 3 if j else k % 3], x + q * math.cos(a), y + q * math.sin(a), h + random.uniform(-.4, .5) * r * .5, (e, e, e * .78))
        me = nuevo('t', [(.22 * math.cos(i * 1.047), .22 * math.sin(i * 1.047), z) for z in (0, h) for i in range(6)], [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], ['tronco']); poner(me, x, y)
    for i, (x, y, h, r) in enumerate(((-24, 33, 6.5, 4.2), (-14, 38, 7.4, 4.8), (-3, 36.5, 6.4, 4.0), (8, 38.5, 7.8, 5.0), (19, 35, 6.6, 4.4), (28, 28, 7.2, 4.8), (36, 19, 6.2, 4.0), (-37, 27, 7.4, 4.6), (-43, 15, 6.2, 4.0), (-41, 2, 5.6, 3.4), (39, -12, 6, 3.6), (-37, -14, 6, 3.7))): arbol(x, y, h, r, i)
    for x, y, s in ((0, 12.5, 1.15), (.5, 12.2, .8), (-.55, 12.9, .85), (.1, 13.1, .75)): poner(A[1], x, y, Z1 + 3.2 + s * .25, (s, s, s * .85), padre=base)


# ---------------------------------------------------------------- linea dorada
def linea(pts, n, r=.075):
    cu = bpy.data.curves.new(n, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = 24; sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for p, q in zip(sp.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    cu.materials.append(MATS['oro']); cu.bevel_factor_mapping_start = cu.bevel_factor_mapping_end = 'SPLINE'; o = bpy.data.objects.new(n, cu); bpy.context.scene.collection.objects.link(o); return o

def lineas():
    h = .1; r = []
    for sx in (-1, 1):
        ram = [(sx * camino(t)[0], camino(t)[1], h) for t in (0, .2, .4, .6, .8, .93)]
        r.append(linea([(0, -150, h), (0, -100, h), (0, -72, h)] + ram + [(sx * 20, -7.4, h), (sx * 10, -9.3, h), (sx * 2.2, -8.6, h), (0, -7.2, h)], f'oro{sx}'))
    r.append(linea([(0, -7.3, h), (0, -6.75, .25), (0, -4.75, Z1 + .1), (0, -4, Z1 + .1), (0, -1, Z1 + .1), (0, 3, Z1 + .1), (0, 11, Z1 + .12)], 'oroP', .055)); return r


# ---------------------------------------------------------------- escena: papel, luz y motor
def escena(ancho, alto, muestras):
    s = bpy.context.scene; bpy.ops.mesh.primitive_plane_add(size=1); p = bpy.context.object; me = p.data; bpy.data.objects.remove(p)
    me = nuevo('papel', [(-900, -900, 0), (900, -900, 0), (900, 900, 0), (-900, 900, 0)], [(0, 1, 2, 3)], ['papel']); o = bpy.data.objects.new('papel', me); s.collection.objects.link(o)
    so = bpy.data.lights.new('sol', 'SUN'); so.energy = 3.9; so.angle = math.radians(2.6); so.color = (1, .9, .76); q = bpy.data.objects.new('sol', so); q.rotation_euler = V((-.62, .5, .62)).to_track_quat('Z', 'Y').to_euler(); q.rotation_euler = V((-.75, -.42, .8)).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(q)
    w = bpy.data.worlds.new('cielo'); s.world = w; w.use_nodes = True; f = w.node_tree.nodes['Background']; f.inputs[0].default_value = (.60, .66, .76, 1); f.inputs[1].default_value = .8; nt = w.node_tree; lp = nt.nodes.new('ShaderNodeLightPath'); f2 = nt.nodes.new('ShaderNodeBackground'); f2.inputs[0].default_value = FONDO; mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(f.outputs[0], mx.inputs[1]); nt.links.new(f2.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['World Output'].inputs[0])
    for x, y, z, e in ((0, 5, 3.4, 260), (0, 14, 5.8, 420), (-7.7, 4, 3.6, 120), (7.7, 4, 3.6, 120)):
        l = bpy.data.lights.new('int', 'POINT'); l.energy = e; l.color = (1, .72, .42); l.shadow_soft_size = .5; k = bpy.data.objects.new('int', l); k.location = (x, y, z); s.collection.objects.link(k); k.parent = bpy.data.objects.get('capa-baja')
    r = s.render; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = ancho, alto, 100; s.eevee.taa_render_samples = muestras
    e = s.eevee
    for k, v in dict(use_raytracing=True, use_shadows=True, shadow_ray_count=2, shadow_step_count=6, use_fast_gi=True, fast_gi_method='GLOBAL_ILLUMINATION', fast_gi_distance=6.0).items():
        if hasattr(e, k): setattr(e, k, v)
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError: pass
    s.view_settings.exposure = .32; r.image_settings.file_format = 'PNG'; r.film_transparent = False
    c = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', c); c.clip_end = 900; s.collection.objects.link(co); s.camera = co; return co
