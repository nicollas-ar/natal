"""Modela o Danilo (líder do grupo de jovens do Krampus) com Blender por Python
e exporta um .glb para o jogo.

Uso (no GitHub Actions ou localmente, com o pacote bpy instalado):
    python blender/gerar_danilo.py -- static/krampus/modelos/danilo.glb

A forma do corpo é feita com metaballs: elipsoides que se fundem numa superfície
única, como argila. Assim braços, pescoço e tronco ficam ligados orgânicamente,
em vez de peças coladas. Medidas em metros, pés em z=0, Z para cima (o exportador
converte para Y para cima, que é o que o Three.js usa).
"""
import os
import sys
import bpy

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "danilo.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)

PELE = (0.73, 0.52, 0.40, 1)
CABELO = (0.12, 0.10, 0.10, 1)
CAMISETA = (0.92, 0.90, 0.87, 1)
CALCA = (0.19, 0.24, 0.31, 1)
TENIS = (0.10, 0.12, 0.14, 1)
BRANCO = (0.93, 0.91, 0.87, 1)
IRIS = (0.30, 0.20, 0.15, 1)
BARBA = (0.20, 0.16, 0.15, 1)


def material(nome, cor, rugosidade=0.8):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = cor
    bsdf.inputs["Roughness"].default_value = rugosidade
    return m


def metaball(nome, partes, resolucao=0.03, limiar=0.6):
    """partes: lista de (tipo, centro, raio, tamanho ou None, rigidez)."""
    mb = bpy.data.metaballs.new(nome)
    mb.resolution = resolucao
    mb.threshold = limiar
    ob = bpy.data.objects.new(nome, mb)
    bpy.context.collection.objects.link(ob)
    for tipo, centro, raio, tamanho, rigidez in partes:
        el = mb.elements.new(type=tipo)
        el.co = centro
        el.radius = raio
        el.stiffness = rigidez
        if tamanho:
            el.size_x, el.size_y, el.size_z = tamanho
    return ob


def converter(ob, mat):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target="MESH")
    m = bpy.context.view_layer.objects.active
    m.data.materials.clear()
    m.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return m


def esfera(nome, centro, escala, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=14, location=centro)
    o = bpy.context.active_object
    o.name = nome
    o.scale = escala
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


E = "ELLIPSOID"
B = "BALL"

# Pele: cabeça, pescoço, braços e mãos, fundidos num só corpo.
mat_pele = material("Pele", PELE)
pele = metaball("Pele", [
    (E, (0, 0, 1.58), 0.19, (0.85, 0.95, 1.10), 2.0),   # cabeça
    (E, (0, 0, 1.36), 0.075, (0.90, 0.90, 1.6), 1.6),   # pescoço
    (E, (-0.30, 0, 1.22), 0.07, (0.9, 0.9, 2.2), 1.4),  # ombro/braço esquerdo
    (E, (0.30, 0, 1.22), 0.07, (0.9, 0.9, 2.2), 1.4),   # ombro/braço direito
    (E, (-0.33, 0, 0.92), 0.058, (0.9, 0.9, 2.0), 1.4), # antebraço esquerdo
    (E, (0.33, 0, 0.92), 0.058, (0.9, 0.9, 2.0), 1.4),  # antebraço direito
    (B, (-0.34, 0, 0.66), 0.055, None, 1.2),            # mão esquerda
    (B, (0.34, 0, 0.66), 0.055, None, 1.2),             # mão direita
    (B, (0, -0.095, 1.60), 0.045, None, 1.0),           # nariz
])
pele_mesh = converter(pele, mat_pele)

# Camiseta: tronco e mangas.
mat_camiseta = material("Camiseta", CAMISETA, 0.9)
camiseta = metaball("Camiseta", [
    (E, (0, 0, 1.13), 0.15, (1.5, 0.95, 1.7), 2.0),     # peito
    (E, (-0.22, 0, 1.22), 0.09, (1.0, 0.95, 1.2), 1.6), # manga esquerda
    (E, (0.22, 0, 1.22), 0.09, (1.0, 0.95, 1.2), 1.6),  # manga direita
])
camiseta_mesh = converter(camiseta, mat_camiseta)

# Calça jeans: quadril e pernas.
mat_calca = material("Calca", CALCA, 0.85)
calca = metaball("Calca", [
    (E, (0, 0, 0.78), 0.13, (1.6, 0.9, 0.8), 2.0),      # quadril
    (E, (-0.10, 0, 0.45), 0.09, (0.9, 0.9, 2.4), 1.6),  # coxa esquerda
    (E, (0.10, 0, 0.45), 0.09, (0.9, 0.9, 2.4), 1.6),   # coxa direita
    (E, (-0.10, 0, 0.16), 0.075, (0.9, 0.9, 2.4), 1.6), # canela esquerda
    (E, (0.10, 0, 0.16), 0.075, (0.9, 0.9, 2.4), 1.6),  # canela direita
])
calca_mesh = converter(calca, mat_calca)

# Cabelo curto, sobre a cabeça.
mat_cabelo = material("Cabelo", CABELO, 0.6)
cabelo = metaball("Cabelo", [
    (E, (0, 0.01, 1.70), 0.13, (1.05, 1.0, 0.45), 1.5),
    (E, (0, -0.03, 1.66), 0.10, (1.0, 0.7, 0.5), 1.2),
])
cabelo_mesh = converter(cabelo, mat_cabelo)

# Tênis.
mat_tenis = material("Tenis", TENIS, 0.7)
tenis = metaball("Tenis", [
    (E, (-0.10, -0.035, 0.03), 0.065, (1.0, 1.9, 0.6), 1.6),
    (E, (0.10, -0.035, 0.03), 0.065, (1.0, 1.9, 0.6), 1.6),
])
tenis_mesh = converter(tenis, mat_tenis)

# Olhos: branco e íris, pequenos e à frente do rosto.
mat_branco = material("Branco", BRANCO, 0.4)
mat_iris = material("Iris", IRIS, 0.3)
for lado, x in (("esq", -0.07), ("dir", 0.07)):
    esfera(f"Olho_{lado}", (x, -0.165, 1.61), (0.030, 0.012, 0.030), mat_branco)
    esfera(f"Iris_{lado}", (x, -0.177, 1.61), (0.016, 0.008, 0.016), mat_iris)

# Boca: linha escura curta.
mat_barba = material("Barba", BARBA, 0.9)
esfera("Boca", (0, -0.17, 1.52), (0.035, 0.008, 0.012), mat_barba)

# Exporta tudo como um único .glb, com materiais.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=True,
)
print("Modelo do Danilo exportado para", OUT, flush=True)
# O bpy pode dar segmentation fault ao encerrar o interpretador; a exportação já terminou.
os._exit(0)
