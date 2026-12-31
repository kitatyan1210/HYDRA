"""Finish pass on the machined parts, mandible and street furniture."""
# Silhouette of a broken enamel edge. Teeth seat in the upper lip and the movable mandible.
parts['jaw']=[(t,c) for t,c in parts['jaw'] if c==stone]
parts['Mantle']=[(t,c) for t,c in parts['Mantle'] if c!=(168,149,117,54) and not(c in (ice,blue) and min(p[0][1] for p in t)>16)]
loft('jaw',[(0,13.11,6.5,1.65,1.73),(0,13.94,7.44,2.54,1.99),(0,14.26,7.49,2.27,1.9)],(82,65,59,43),14)
loft('Mantle',[(0,15.51,7.29,2.35,1.75),(0,16.01,7.17,2.58,2.1),(0,16.58,7.16,1.41,1.76)],(73,68,64,47),14)
for s,side in [(-1,'left'),(1,'right')]:
    for j in range(6):
        x=s*(.22+j*.375)
        z=9.15-.227*x*x
        l=rng.uniform(.38,.71)+(.6 if j==4 else 0)
        scute('Mantle',(x,15.98,z-.19),(x*.96,15.6-l,z+.18),.193,.229,(170,155,128,54))
        scute('jaw',(x,13.89,z-.18),(x*1.06,14.17+rng.uniform(.31,.74),z+.12),.173,.181,(167,155,131,54))
    for j in range(4):
        scute('Mantle',(s*(1.5+.34*j),15.68,8.04-.22*j),(s*(3.24+.24*j),16.16+.5*j,6.75),.54,.56,(92,82,74,46))
    scute('Mantle',(s*.33,16.28,8.69),(s*2.72,17.39,8.21),.43,.32,(38,32,30,41))
    scute('Mantle',(s*.65,16.56,8.99),(s*2.22,17.04,8.62),.152,.14,blue)
    scute('Mantle',(s*.19,16.75,8.82),(s*3.3,18.16,7.55),.47,.45,(118,110,97,51))
    tube('Mantle',(s*.53,16.17,9),(s*.74,16.25,9.16),.121,.106,dark)
    # service hatch with stencil and countersunk bolts on each shoulder
    g=side+'Mantle'
    m=Euler((0,s*.09,-s*.16)).to_matrix()
    def pt(x,y,z):return tuple(Vector((s*1.84,1.22,1.16))+m@Vector((x,y,z)))
    panel(g,pt(0,-.015,.166),(.48,.43,.043),dark,.014,(0,s*.09,-s*.16))
    for i,rows in enumerate([['111','101','101','101','111'],['010','110','010','010','111']]):
        for j,row in enumerate(rows):
            for k,cell in enumerate(row):
                if cell=='1':
                    panel(g,pt((i*4+k-3)*.052,.113-j*.062,.193),(.053,.063,.012),chalk,.002,(0,s*.09,-s*.16))
    for x in [-.565,.565]:
        for y in [-.266,.266]:
            tube(g,pt(x,y,.104),pt(x,y,.133),.048,.041,dark,8)
            tube(g,pt(x,y,.131),pt(x,y,.139),.022,.021,steel,6)
    for j in range(3):
        p=(s*(.86+j*.081),.59,1.77)
        for k in range(1,11):
            a=k*pi/10
            q=(s*(.86+j*.081+.45*sin(a)),.09+.5*cos(a),1.77+.14*sin(a))
            tube('engine',p,q,.045,.045,dark if k%4 else brass,8);p=q
    for k in range(8):
        panel('engine',(s*(.34+k*.081),1.68,1.891),(.036,.074,.017),dark,.004,(0,0,-.42))
    for j in range(-6,7,2):
        # Worn curb units and retaining bolts along the parapet
        for k in range(9):
            box('Debris',s*9.73,.107,j*10+k*2.18,.51,.22,2.13,concrete if k%2 else iron)
    for g in ['tower0','tower1','tower2']:
        for i in range(2):
            for k in range(8):
                x=(k-3.5)*.128
                if i:box(g,s*.48,.39,x,.038,.78,.009,metal)
                else:box(g,x,.39,s*.48,.009,.78,.038,metal)
# Blackened iron lamp hoods and recessed warm strips, conical bases
parts['Debris']=[(tri,c) for tri,c in parts['Debris'] if c!=fire]
bases=set()
for tri,c in parts['Debris']:
    if c!=steel:continue
    for (x,y,z),n in tri:
        if abs(y-6.46)<.001 and abs(z-round(z/20)*20)<.001:bases.add((round(x,2),round(z)))
for x,z in sorted(bases):
    panel('Debris',(x,6.46,z),(1.35,.22,.53),dark,.078)
    box('Debris',x,6.342,z,1.12,.031,.32,fire)
    for j in range(4):box('Debris',x+j*.25-.375,6.318,z,.024,.044,.34,iron)
    tube('Debris',(math.copysign(8.45,x),0,z),(math.copysign(8.45,x),.71,z),.24,.16,iron)
# Lamp mitres, wheels and a canted hatch on the derelict patrol cars
for s in (-1,1):
    for z in [-1.54,1.49]:
        tube('PatrolCar',(s*.84,.47,z),(s*1.21,.47,z),.488,.488,dark,18)
        tube('PatrolCar',(s*1.21,.47,z),(s*1.234,.47,z),.273,.253,steel,12)
        tube('PatrolCar',(s*1.23,.47,z),(s*1.245,.47,z),.155,.138,dark,8)
    panel('PatrolCar',(s*1.16,.81,.04),(.045,.62,1.14),iron,.017,(0,s*.12,-s*.11))
    panel('PatrolCar',(s*1.21,1.07,.41),(.052,.048,.24),steel,.01)
panel('PatrolCar',(0,1.06,2.07),(1.94,.13,.89),iron,.045,(.29,0,0))
