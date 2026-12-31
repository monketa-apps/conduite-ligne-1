"""Implantation des boutons de la tablette, partagée par rame.py (volumes) et textures.py (sérigraphie)."""
D=(.503,.864);M=(.864,-.503);O=(.315,1.07)          # le long de la tablette vers le conducteur, puis vers le bandeau
lieu=lambda a,b:(O[0]+D[0]*a+M[0]*b,O[1]+D[1]*a+M[1]*b)
TABLETTE=(.08,.78,.78,1.54);CONSOLE=(-1.06,-.74,1.14,1.96);PX=4000      # emprises (x0, x1, z0, z1) et pixels par mètre
# (a, b, couleur, pictogramme, libellé)
BOUTONS=[(0,0,"touche",0,"PORTES G"),(0,.047,"touche",1,"FERM."),(0,.094,"touche",2,"PORTES D"),(.050,0,"tcouleur",3,"GONG"),(.050,.047,"touche",4,"PHARES"),(.050,.094,"touche",5,"ESSUIE-G."),
    (.100,0,"touche",6,"SABLE"),(.100,.047,"tbleu",7,"RAMPE"),(.100,.094,"touche",8,"MICRO"),(.205,.098,"tbleu",9,"AIG. G"),(.255,.098,"touche",10,"AIG. D"),(.295,.030,"touche",11,"VENTIL.")]
LEVIERS=[(-.095,.045,.060,"SENS"),(.205,.030,.030,"FEUX")]
ARRET=(.355,.078)
