"""Rebuild the bone sculpture and nebula using numpy, scipy, scikit-image, Pillow."""
from pathlib import Path
import numpy as np
from scipy import ndimage
from skimage.measure import marching_cubes
from PIL import Image

out = Path('src/world')

def skull():
    steps = 76
    x,y,z=np.mgrid[-1.2:1.2:complex(steps),-1.35:1.35:complex(steps),-1.2:1.2:complex(steps)]
    X = abs(x)
    def blob(a,b,c,w,h,d,slope=0):
        return (np.sqrt(((X-a)/w)**2+((y-b+(X-a)*slope)/h)**2+((z-c)/d)**2)-1)*min(w,h,d)
    def union(a,b,s=.1):
        return np.minimum(a,b)-np.maximum(0,s-abs(a-b))**2/(4*s)
    def cut(b,s=.045):
        nonlocal shape
        shape = -union(-shape,b,s)
    def add(b,s=.1):
        nonlocal shape
        shape = union(shape,b,s)

    shape = blob(0,.41,-.2,.867,.89,.96)
    add(blob(0,.19,.21,.784,.82,.708),.24)
    add(blob(0,-.32,.404,.53,.494,.43),.17)
    add(blob(.413,.27,.73,.361,.173,.20,-.15),.12)
    add(blob(0,.05,.81,.173,.295,.196),.095)
    add(blob(.568,-.224,.602,.242,.227,.219,.45),.1)
    add(blob(.612,-.179,.214,.134,.145,.467),.11)
    add(blob(.546,-.574,.125,.102,.44,.138,-2.58))
    add(blob(.365,-.88,.437,.21,.189,.376,-.66))
    add(blob(0,-1.005,.612,.423,.175,.226))
    add(blob(.708,.031,.444,.081,.327,.148))
    add(blob(.217,-.527,.623,.261,.151,.189,-.14))
    cut(blob(.365,.019,.971,.31,.287,.54,-.15))
    cut(blob(.39,-.024,.819,.312,.251,.321,-.14))
    cut(blob(.074,-.331,.909,.103,.149,.216,-.12))
    cut(blob(0,-.256,.924,.085,.193,.2))
    cut(blob(.784,-.055,.081,.173,.235,.28))
    cut(blob(.42,-.687,.795,.23,.131,.32))
    cut(blob(0,-.741,.945,.714,.14,.346))
    cut(blob(0,-.697,.455,.436,.121,.38))
    # Upper and lower dental arches, with individually modelled teeth.
    for i in range(6):
        a=(i+.5)*np.pi/12
        u,v=.463*np.sin(a),.536+.287*np.cos(a)
        add(blob(u,-.646+.03*i,v,.062,.116,.087),.013)
        add(blob(u*.98,-.852+.033*i,v-.016,.055,.117,.079),.013)
    rng=np.random.default_rng(345)
    shape += .009*ndimage.gaussian_filter(rng.normal(size=x.shape),.85)
    v,faces,n,_=marching_cubes(shape,level=0,allow_degenerate=False)
    # Estimate ambient occlusion in two bands in the underlying volume.
    shade=np.zeros(len(v))
    for sigma in (2.2,6.5):
        blur=ndimage.gaussian_filter((shape<0).astype(float),sigma)
        shade+=ndimage.map_coordinates(blur,v.T,order=1)*.5
    colors=np.clip(1.85-shade*2.7,.065,1.0)
    pts=(v/(steps-1)-.5)*[2.4,2.7,2.4]
    faces=faces[:,::-1]
    # The file stores little-endian vertex and triangle counts, signed
    # 16-bit XYZ and brightness, then the regular triangle index buffer.
    print('Bone vertices',len(pts),'triangles',len(faces))
    assert len(pts)<65536
    with open(out/'bone.bin','wb') as f:
        np.array([len(pts),len(faces)],'<u4').tofile(f)
        np.round(np.c_[pts,colors]*20000).astype('<i2').tofile(f)
        faces.astype('<u2').tofile(f)

def sky():
    rng=np.random.default_rng(739)
    w,h=4096,2048
    def noise(n):
        a=rng.standard_normal((n,2*n),dtype=np.float32)
        a=np.pad(a,((1,1),(1,1)),mode='wrap')
        a=Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC,box=(1,1,2*n+1,n+1))
        return np.asarray(a)
    def field():
        return sum(noise(n)*amp for n,amp in [(6,.34),(12,.22),(24,.15),(48,.113),(96,.085),(192,.053),(384,.034),(768,.023),(1536,.014)])
    y=np.linspace(0,1,h)[:,None].astype('f')
    x=np.linspace(0,np.pi*2,w).astype('f')
    dust=field()
    nebula=field()
    band=np.exp(-((y-.665+.087*np.sin(3*x+1)+nebula*.062)/.14)**2)
    gas=np.maximum(0,.76+nebula*.74+field()*.3)
    light=gas**2*band*np.exp(-np.abs(dust+.04)*2.05)
    warm=np.clip(field()+.18,0,1)
    space=np.array([5,9,21],'f')+((gas*.27+band*.32)*np.sin(y*np.pi))[:,:,None]*[9,18,33]
    space+=light[:,:,None]*[23,36,61]+(light*warm)[:,:,None]*[59,15,-33]
    space+=np.clip(dust+.33,0,1)[:,:,None]*[3,4,6]
    space+=rng.normal(0,1.6,(h,w,1))
    # Galactic dust, from faint pinpoints to soft haloes.
    for _ in range(37500):
        px,py=rng.integers([8,280],[w-8,h-40])
        if rng.random()>.3+light[py,px]:continue
        r=.26+rng.random()**6*.74
        grid=np.arange(-6,7)
        a=(grid+rng.random())**2+(grid+rng.random())[:,None]**2
        lum=(np.exp(-a/(2*r*r))+np.exp(-a/(18*r*r))*.12)*rng.uniform(59,265)
        space[py-6:py+7,px-6:px+7]+=lum[:,:,None]*rng.choice([[.76,.86,1],[1,.78,.55],[.99,.93,.85]])
    Image.fromarray(np.clip(space,0,255).astype('uint8')).save(out/'firmament.webp',quality=92)

def patina():
    rng=np.random.default_rng(221)
    size=768
    def noise(n):
        a=rng.standard_normal((n,n),dtype=np.float32)
        return ndimage.zoom(a,size/n,mode='grid-wrap',grid_mode=True)
    stone=sum(noise(n)*strength for n,strength in [(9,.65),(21,.42),(48,.29),(96,.185),(192,.2),(384,.13),(768,.16)])
    # Silicate veins in the stone. Fine pits break up specular reflections.
    seam=np.exp(-np.abs(noise(8)+stone*.42)*14)
    d=np.clip(219+31*stone-63*seam+noise(768)*21,44,255)
    d-=np.maximum(0,noise(384)-1.78)*125
    color=np.clip(np.dstack([d,d-2,d-6]),0,255)
    Image.fromarray(color.astype('uint8')).save(out/'patina.webp',quality=93)

if __name__=='__main__':
    skull()
    patina()
    sky()
