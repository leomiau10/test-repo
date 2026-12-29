/* Tiko y los Pompis: datos de mundos y niveles.
   Cada nivel es un objeto con su tema, su punto de inicio y una función build(L)
   que coloca plataformas, objetos y enemigos con las piezas del constructor L. */
(function(){
const PI=Math.PI;

window.TIKO_THEMES={
  beach:  {sky:0x8fdcf2,fog:[45,170],sea:'water',seaC:0x2fb3d6,grass:0x6cc04a,dirt:0xa8703f,stone:0xbdb6a6,moss:0x8fd46a,wood:0xc58b4e,sand:0xf3dc9a,rock:0x9c9488,leaf:[0x3fae4f,0x5cc45a],hemi:[0xeafcff,0x55803a,.8],sun:[0xfff0cc,.95],song:0},
  jungle: {sky:0xa6dcb8,fog:[30,120],sea:'water',seaC:0x2f8f7a,grass:0x3f9a3a,dirt:0x6b4a2b,stone:0x8f9a86,moss:0x5cae4a,wood:0x9a6a3c,sand:0xb7c26a,rock:0x6f7a66,leaf:[0x2d7f34,0x3c9a3a],hemi:[0xe8ffe8,0x2f5a2a,.78],sun:[0xfff2c8,.85],song:1},
  volcano:{sky:0xf2a27a,fog:[30,125],sea:'lava',seaC:0xff5a1f,grass:0x6b5a50,dirt:0x3d3030,stone:0x6b5e5a,moss:0x7a6a5a,wood:0x7a4e30,sand:0x4a3a36,rock:0x4a3c3a,leaf:[0x6a7a3a,0x5a6a30],hemi:[0xffe0cc,0x5a2a1a,.72],sun:[0xffc89a,.9],song:2},
  cave:   {sky:0x120e18,fog:[9,36],sea:'lava',seaC:0xc8401a,grass:0x4a4258,dirt:0x2a2430,stone:0x5a5262,moss:0x6a5a7a,wood:0x6a4a30,sand:0x3a3242,rock:0x3a3442,leaf:[0x4a5a6a,0x3a4a5a],hemi:[0x8a7aa8,0x1a1420,.42],sun:[0x9a8ac8,.3],dark:true,song:2},
  cloud:  {sky:0xb9d4ff,fog:[40,160],sea:'cloud',seaC:0xffffff,grass:0xeef2ff,dirt:0xc9d2ea,stone:0xd8dcef,moss:0xf6e7a8,wood:0x8a6a9a,sand:0xffffff,rock:0x9aa2c2,leaf:[0xf2c94c,0xe8b23a],hemi:[0xffffff,0x8aa0d0,.85],sun:[0xfff6e0,1],song:3}
};

window.TIKO_WORLDS=[
  {name:'Archipiélago Mango',need:0,levels:['1-1','1-2','1-J'],c:0xff6b4a},
  {name:'Selva Musgosa',need:10,levels:['2-1','2-2','2-J'],c:0x3fae4f},
  {name:'Volcán Ceniza',need:20,levels:['3-1','3-2','3-J'],c:0xff8a3d},
  {name:'Fortaleza del Barón',need:28,levels:['F'],c:0x9b7bff}
];

window.TIKO_LEVELS={

hub:{name:'Bahía Mango',theme:'beach',start:[0,0,8],build(L){
  L.isle(0,0,15,0);
  L.portal(0,-10,0,-5);L.portal(1,-4,0,-11);L.portal(2,4,0,-11);L.portal(3,10,0,-5);
  L.house(-9,0,6);L.palm(9,0,7);L.palm(12,0,1);L.palm(-12.5,0,-1);L.tree(6,0,10);L.tree(-3.5,0,11.5,.8);
  L.rock(13,-.2,-6,1.3);L.rock(-13,-.2,-7,1);
  L.block(0,-.2,17,2.4,.4,4,{m:'wood'});
  L.hint(0,8,3,'Entra en una flor-portal para elegir nivel · Esc pausa el juego','Entra en una flor-portal para elegir nivel');
}},

'1-1':{name:'Playa de Bienvenida',world:0,theme:'beach',start:[0,0,4],build(L){
  L.isle(0,0,8,0);
  L.tree(-5.5,0,1.5);L.palm(4.8,0,4.6);L.palm(-3.5,0,-6);L.rock(6.6,-.3,1,1.1);
  L.hint(0,4,3,'Muévete con WASD o las flechas · la cámara te sigue sola (R la centra)','Muévete con el joystick · la cámara te sigue sola');
  L.ring(0,.8,0,3.6,10);L.line([-6.2,.8,-1],[-6.2,.8,-4],3);
  L.cage(5,0,-3);
  L.shroom(-3,0,3.5);L.ring(-3,8.5,3.5,1.2,6);L.hint(-3,3.5,1.6,'¡Hongo saltarín! Cae encima con culetazo para volar más alto','¡Hongo saltarín! Cae encima con Culetazo para volar más alto');
  L.note(-6,.9,4);
  L.isle(0,-11,1.8,.5,'stone');L.isle(2.5,-15.5,1.8,1,'stone');L.isle(0,-20,1.8,1.5,'stone');
  L.hint(0,-6.4,2.2,'Mantén Espacio para saltar más alto','Mantén Saltar para saltar más alto');
  L.arc([0,0,-6.6],[0,.5,-10],1.4,3);L.arc([0,.5,-11],[2.5,1,-15.5],1.5,3);L.arc([2.5,1,-15.5],[0,1.5,-20],1.5,3);
  L.note(2.5,3.3,-15.5);
  L.isle(0,-29,7,1.5);
  L.palm(-5.2,1.5,-31.5);L.tree(5.6,1.5,-25.5);
  L.bell(-2.5,1.5,-23.8);
  L.beetle([-4,1.5,-28.5],[4,1.5,-28.5]);
  L.hint(0,-23.5,2.5,'Golpe de cola: J o Shift · rompe cajas y vence bichos','Pulsa Cola para golpear: rompe cajas y vence bichos');
  L.crate(4,1.5,-32);L.crate(5.1,1.5,-31);L.crate(-4.5,1.5,-25.5);
  L.cage(-4,1.5,-33);
  L.note(1,2.4,-34.6);
  L.ring(0,2.3,-29,2.4,8);
  L.block(0,1.2,-40,3.5,.6,3.5,{m:'wood',move:{x:4,s:.9}});
  L.line([-3,2.5,-40],[3,2.5,-40],4);
  L.block(0,-1.5,-50,12,6,12,{m:'grass'});
  L.crab([-4,1.5,-47.5],[3,1.5,-47.5]);
  L.hint(0,-45.2,2.5,'Si el cangrejito se esconde: salta y pulsa C en el aire (culetazo)','Si el cangrejito se esconde: salta y pulsa Culetazo en el aire');
  L.cage(4,1.5,-54);
  L.note(-4.5,2.4,-54.5);
  L.crate(-1.5,1.5,-54,'heart');
  L.line([-4,2.3,-45],[4,2.3,-45],5);L.line([4.8,2.3,-46.5],[4.8,2.3,-51.5],3);
  L.block(-8.5,2.4,-50,2.2,.8,2.2,{c:0xff8a3d});
  L.block(-11.5,3.6,-52,2,.8,2,{c:0x3db5ff,fall:true});
  L.block(-14.5,4.8,-50,2,.8,2,{c:0xff5fa2,fall:true});
  L.block(-18,5,-50,3.5,.8,3.5,{m:'stone'});
  L.gem(-8.5,3.6,-50);L.gem(-11.5,4.8,-52);L.gem(-14.5,6,-50);
  L.cage(-18,5.4,-50);
  L.ring(-18,6.2,-50,1.3,5);
  L.block(0,2,-60,3.5,.6,3.5,{m:'wood',move:{y:1.5,s:.8}});
  L.note(0,5.3,-60);
  L.isle(0,-69,6,3.5);
  L.bell(-3,3.5,-65.5);
  L.tree(-3.8,3.5,-71.8);L.palm(3.9,3.5,-72.2);
  L.ring(0,4.3,-68,3,8);
  L.goal(0,3.5,-73);
  L.block(8.5,3.25,-70,2.2,.5,2.2,{m:'wood',tag:'garden'});
  L.block(11.7,3.25,-70.5,2.2,.5,2.2,{m:'wood',tag:'garden'});
  L.block(16.5,3,-71,5,1,5,{m:'grass'});
  L.tree(18,3.5,-72.8,.7);
  L.cage(16.5,3.5,-71);
  L.ring(16.5,4.3,-71,1.8,6);
  L.lockcage(-4,0,-4.2);L.key(-18,6.9,-51.6);
}},

'1-2':{name:'Puentes Colgantes',world:0,theme:'beach',start:[0,1,3],build(L){
  L.isle(0,0,6,1);
  L.palm(-4,1,2.5);L.tree(3.6,1,3.4);
  L.cage(-3.5,1,-2.5);
  L.note(4,1.9,1.2);
  L.ring(0,1.8,0,2.6,8);
  L.planks(0,-6.3,0,-16.8,1,8);
  L.line([0,1.8,-7],[0,1.8,-16],6);
  L.note(0,3.1,-12);
  L.isle(0,-24,5,1.5);
  L.arc([0,1,-16.8],[0,1.5,-19.5],1.2,2);
  L.bell(-2.5,1.5,-20.5);
  L.beetle([-3,1.5,-24],[3,1.5,-24]);
  L.crate(-3,1.5,-27);L.crate(-1.9,1.5,-27.6);
  L.cage(2.5,1.5,-27.5);
  L.hint(29,-29,1.6,'¡Cuidado! Los bloques de colores se caen si te quedas encima','¡Cuidado! Los bloques de colores se caen si te quedas encima');
  L.planks(5.3,-24,18.8,-24,1.5,9);
  L.line([6,2.3,-24],[18,2.3,-24],6);
  L.block(21.7,1.2,-24,3,.6,3,{m:'wood',move:{z:3,s:.8}});
  L.note(21.7,3,-24);
  L.isle(29,-24,5,2);
  L.crab([27,2,-21.5],[31,2,-21.5]);
  L.bell(26,2,-26.2);
  L.cage(31.6,2,-26.4);
  L.crate(29,2,-20.3,'heart');
  L.ring(29,2.8,-24,2.2,6);
  L.block(29,2.6,-30.5,2,.8,2,{c:0xff8a3d});
  L.block(29,3.8,-33.5,2,.8,2,{c:0x3db5ff,fall:true});
  L.block(31.5,5,-35.5,2,.8,2,{c:0xff5fa2,fall:true});
  L.block(31.5,5.2,-39.5,3,.8,3,{m:'stone'});
  L.gem(29,3.8,-30.5);L.gem(29,5,-33.5);L.gem(31.5,6.2,-35.5);
  L.cage(31.5,5.6,-39.5);
  L.note(30.3,6.5,-40.4);
  L.planks(34.3,-24,45.8,-24,2,8);
  L.beetle([36,2,-24],[44,2,-24],1.3);
  L.line([35,2.8,-24],[45,2.8,-24],5);
  L.block(48.8,2.5,-24,3,.6,3,{m:'wood',move:{y:1.6,s:.8}});
  L.note(48.8,5.6,-24);
  L.isle(56,-24,5,4.5);
  L.palm(58.6,4.5,-20.6);L.tree(53.4,4.5,-20.8);
  L.ring(56,5.3,-24,2.8,8);
  L.goal(59,4.5,-24,-PI/2);
  [-30.2,-31.6,-33,-34.4].forEach(z=>L.block(56,4.3,z,1.8,.4,1.2,{m:'wood',tag:'garden'}));
  L.isle(56,-38,3,4.5);
  L.cage(56,4.5,-38.5);
  L.ring(56,5.3,-38,1.8,5);
  L.lockcage(3.5,1,-3);L.key(31.5,6.9,-38.4);
}},

'1-J':{name:'Rey Tenazón',world:0,boss:'crab',theme:'beach',start:[0,0,9],build(L){
  L.isle(0,0,13,0);
  L.palm(-11.5,0,-5);L.palm(11,0,-6.5);L.palm(9.5,0,8.5);L.rock(-9.5,-.2,8.5,1);
  L.goal(0,0,0,0,true);
  L.ring(0,.8,0,10.5,12);L.crate(-6,0,6);L.crate(6,0,6);L.boss('crab');
}},

'2-1':{name:'Río de Troncos',world:1,theme:'jungle',start:[0,1,3],build(L){
  L.isle(0,0,6,1);
  L.tree(-4,1,2,1.2);L.tree(4,1,-2);
  L.ring(0,1.8,0,2.6,8);
  L.cage(-3,1,-3.2);
  L.block(0,-2,-18,8,6,20,{m:'grass'});
  L.log([0,1,-25],[0,1,-9.5],{speed:4,len:7.4});
  L.log([0,1,-25],[0,1,-9.5],{speed:4,len:7.4,delay:2.2});
  L.hint(0,-7.2,2.2,'¡Troncos rodando! Sáltalos con Espacio','¡Troncos rodando! Sáltalos');
  L.line([-2.5,1.8,-11],[-2.5,1.8,-25],6);L.line([2.5,1.8,-11],[2.5,1.8,-25],6);
  L.note(0,2.6,-17);
  L.bell(-2.6,1,-27);
  L.rope([0,4.3,-27.5],[0,4.3,-42]);
  L.hint(0,-26.5,1.8,'Salta para agarrarte a la liana y muévete por ella','Salta para agarrarte a la liana y muévete por ella');
  L.gem(0,3.3,-30);L.gem(0,3.3,-32.5);L.note(0,3.3,-35);L.gem(0,3.3,-37.5);L.gem(0,3.3,-40);
  L.isle(0,-47,5,1.5);
  L.trunk(4.6,-51.2,3.2);L.block(4.6,3.2,-51.2,2,.4,2,{m:'wood'});
  L.monkey(4.6,3.4,-51.2);
  L.bee(-2,4,-46,2.5);
  L.cage(-3,1.5,-49.6);
  L.sw(0,1.5,-50.2,'b1');
  L.hint(0,-49,2,'Pulsa el interruptor con un culetazo (C en el aire)','Pulsa el interruptor con un Culetazo en el aire');
  [[-52.9,1.4],[-54.5,1.55],[-56.1,1.7],[-57.7,1.85]].forEach(([z,y])=>L.block(0,y,z,2,.4,1.4,{m:'wood',tag:'b1'}));
  L.isle(0,-64,5,2);
  L.bell(0,2,-60.6);
  L.bee(2,4.5,-65,2.2);
  L.crate(3,2,-61.4);L.crate(3.9,2,-62.3);
  L.cage(3.5,2,-66.6);
  L.note(-3,3,-61.5);
  L.ring(0,2.8,-64,2.4,6);
  L.rope([-5.2,5.5,-64],[-15.6,5.5,-64]);
  L.block(-16.2,3.4,-64,3,.8,3,{m:'wood'});L.trunk(-16.2,-64,3);
  L.cage(-16.6,3.8,-64.6);L.note(-15.6,4.9,-63.2);
  L.gem(-8,4.3,-64);L.gem(-10.5,4.3,-64);L.gem(-13,4.3,-64);
  L.isle(4,-71.5,1.5,3,'wood');L.isle(0,-75.5,1.5,4,'wood');L.isle(-4,-79.5,1.5,5,'wood');
  L.arc([3,2,-68],[4,3,-71.5],1.2,2);L.arc([4,3,-71.5],[0,4,-75.5],1.3,2);L.arc([0,4,-75.5],[-4,5,-79.5],1.3,2);
  L.note(0,6.1,-75.5);
  L.shroom(2.6,1,1,22);L.ring(2.6,11,1,1.3,7);
  L.isle(0,-87,4,5.5);
  L.tree(-2.6,5.5,-89.2,.8);
  L.goal(0,5.5,-89);
  L.ring(0,6.3,-86,2.4,6);
  L.block(5.2,5.25,-87,1.8,.5,1.8,{m:'wood',tag:'garden'});L.block(7.8,5.25,-87,1.8,.5,1.8,{m:'wood',tag:'garden'});
  L.isle(13,-87,3,5.5);
  L.cage(13,5.5,-87);
  L.ring(13,6.3,-87,1.8,5);
  L.lockcage(3.5,1,-3.8);L.key(-4,6.8,-79.5);
}},

'2-2':{name:'Copas de los Árboles',world:1,theme:'jungle',start:[0,6,2],build(L){
  L.disc(0,0,5,6);
  L.cage(-2.5,6,-2);
  L.ring(0,6.8,0,2.6,8);
  L.disc(0,-9,2,6.5);L.disc(3,-14,2,7);
  L.arc([0,6,-5],[0,6.5,-9],1.2,2);L.arc([0,6.5,-9],[3,7,-14],1.3,2);
  L.note(3,8.3,-14);
  L.disc(1,-22.5,5,7.5);
  L.bell(-1.2,7.5,-19);
  L.trunk(5,-24,7.5,.5);L.block(5,8.3,-24,1.6,1.6,1.6,{m:'wood'});
  L.monkey(5,9.1,-24);
  L.cage(-2.2,7.5,-25.6);
  L.crate(-3.2,7.5,-21.2);L.crate(-3.8,7.5,-22.4,'heart');
  L.ring(1,8.3,-22.5,2.4,6);
  L.rope([1,10.6,-27],[1,10.6,-40]);
  L.gem(1,9.7,-30);L.note(1,9.7,-33.5);L.gem(1,9.7,-37);
  L.disc(1,-43,4,8);
  L.sw(1,8,-44,'lift');
  L.hint(1,-41,2,'Otro interruptor: ¡culetazo!','Otro interruptor: ¡Culetazo!');
  L.disc(-5,-43,1.3,8.5,{tag:'lift'});
  L.disc(-13,-43,4,9);
  L.bell(-11,9,-40.6);L.bee(-13,11,-43,3);
  L.cage(-15,9,-45);L.crate(-10.6,9,-45.6);
  L.ring(-13,9.8,-43,2.3,6);
  L.block(-13,8.7,-49.3,2.5,.6,2.5,{m:'wood',move:{x:3,s:.7}});
  L.block(-13,9.9,-53.6,2.5,.6,2.5,{m:'wood',move:{x:3,s:.7}});
  L.disc(-13,-58.5,2.5,10.5);
  L.cage(-13,10.5,-58.8);L.note(-12,11.3,-57.4);
  L.disc(-21,-43,2,9.5);
  L.note(-21,10.6,-43);
  L.disc(-26,-47,2,10);
  L.rope([-26,13.3,-49.3],[-26,13.3,-62]);
  L.gem(-26,12.4,-52);L.note(-26,12.4,-56);L.gem(-26,12.4,-59.5);
  L.disc(-26,-65.5,4,11.5);
  L.bell(-27.6,11.5,-63);
  L.bee(-26,13.5,-66,2.5);
  L.crate(-24,11.5,-67.6);L.crate(-28.4,11.5,-67);
  L.disc(-26,-75.5,4,12);
  L.goal(-26,12,-77.5);
  L.ring(-26,12.8,-74,2.2,6);
  L.disc(-31.2,-75.5,1,12,{tag:'garden'});L.disc(-33.7,-75.5,1,12,{tag:'garden'});L.disc(-36.1,-75.5,1,12,{tag:'garden'});
  L.disc(-39.5,-75.5,3,12);
  L.cage(-39.5,12,-75.5);
  L.ring(-39.5,12.8,-75.5,1.8,5);
  L.lockcage(2.5,6,-2.5);L.key(-13,11.9,-58.1);
}},

'2-J':{name:'Gran Sapo Bombo',world:1,boss:'toad',theme:'jungle',start:[0,0,9],build(L){
  L.isle(0,0,13,0);
  L.tree(-11.5,0,-5,1.3);L.tree(11,0,-6.5,1.2);L.tree(9.8,0,8.2);L.tree(-9.6,0,8.6,.9);
  L.goal(0,0,0,0,true);
  L.ring(0,.8,0,10.5,12);L.crate(-6,0,6);L.crate(6,0,6);L.boss('toad');
}},

'3-1':{name:'Laderas de Ceniza',world:2,theme:'volcano',start:[0,1,3],build(L){
  L.isle(0,0,6,1,'rock');
  L.rock(-4.2,1,2,1);L.crystal(4,1,2.5,0xffb03a);
  L.cage(3,1,-2.6);L.ring(0,1.8,0,2.6,8);
  L.hint(0,-4,2,'Las losas con grietas se hunden en la lava: ¡no te pares!','Las losas con grietas se hunden en la lava: ¡no te pares!');
  [[0,-8.5],[0,-12.5],[2.2,-16.5],[0,-20.5]].forEach(([x,z])=>L.block(x,.8,z,2.5,.6,2.5,{m:'rock',sink:true}));
  L.gem(0,1.9,-8.5);L.note(0,2.7,-12.5);L.gem(2.2,1.9,-16.5);L.gem(0,1.9,-20.5);
  L.isle(0,-28,5,1.5,'rock');
  L.bell(-2,1.5,-24.4);
  L.slug([-3,1.5,-29.2],[2,1.5,-29.2]);
  L.hint(0,-24.6,2,'La babosa quema: véncela con un culetazo (C en el aire)','La babosa quema: véncela con un Culetazo');
  L.crate(-3.5,1.5,-31.2);L.crate(-2.4,1.5,-31.8);
  L.geyser(3.5,1.5,-28,22);
  L.hint(3.5,-28,1.6,'Quédate sobre el géiser: cuando burbujea, ¡te lanza!','Quédate sobre el géiser: cuando burbujea, ¡te lanza!');
  L.block(4,6.6,-34,3,.8,3,{m:'stone'});
  L.cage(4,7,-34.3);L.note(4.9,7.9,-33.1);
  L.isle(0,-37,1.5,1.5,'rock');
  L.geyser(0,1.5,-37,20,1.8);
  L.block(0,.5,-44.5,10,10,8,{m:'rock'});
  L.bell(2,5.5,-42.2);
  L.slug([-3,5.5,-46.4],[3,5.5,-46.4]);
  L.cage(3.6,5.5,-47.6);
  L.crate(-3.6,5.5,-42,'heart');
  L.ring(0,6.3,-44.5,2.6,8);L.note(0,6.4,-47.8);
  L.geyser(-3.5,5.5,-44.5,20,.9);
  L.isle(-10,-44.5,2,9.5,'rock');
  L.cage(-10,9.5,-44.8);L.note(-9.6,10.5,-43.4);
  [[0,-50.75],[-3,-54.5],[0,-58.5]].forEach(([x,z])=>L.block(x,5.2,z,2.5,.6,2.5,{m:'rock',sink:true}));
  L.gem(0,6.3,-50.75);L.note(-3,6.4,-54.5);L.gem(0,6.3,-58.5);
  L.shroom(1.2,5.5,-42.4,18);
  L.isle(0,-65,4.5,5.5,'rock');
  L.crystal(-3,5.5,-67,0xffb03a,.8);
  L.goal(0,5.5,-67.5);
  L.ring(0,6.3,-64,2.2,6);
  L.block(6.3,5.25,-65,1.6,.5,1.6,{m:'stone',tag:'garden'});L.block(8.4,5.25,-65,1.6,.5,1.6,{m:'stone',tag:'garden'});
  L.isle(13,-65,3,5.5,'rock');
  L.cage(13,5.5,-65);
  L.ring(13,6.3,-65,1.8,5);
  L.lockcage(-3,1,-2.6);L.key(-10,10.9,-45.5);
}},

'3-2':{name:'Minas Brillantes',world:2,theme:'cave',start:[0,1,3],build(L){
  L.isle(0,0,6,1,'rock');
  L.crystal(-4,1,2,0x7af0ff);L.crystal(4,1,-3,0xff7af0,.8);
  L.cage(-3,1,-2.6);L.ring(0,1.8,0,2.6,8);
  L.hint(0,2,3,'Está oscuro: tu farolillo despierta a los murciélagos · ¡golpe de cola!','Está oscuro: tu farolillo despierta a los murciélagos · ¡Cola!');
  L.block(0,1.2,-10,3,.6,3,{m:'wood',move:{z:3.5,s:.7}});
  L.note(0,2.9,-10);
  L.isle(0,-21,5,1.5,'rock');
  L.crystal(-3.5,1.5,-24,0x7af0ff);
  L.bat(2,5.5,-21);L.bell(-2,1.5,-17.6);
  L.crate(3,1.5,-24);L.crate(3.8,1.5,-23);
  L.ring(0,2.3,-21,2.4,6);
  L.planks(5.3,-21,16.8,-21,1.5,8);
  L.bat(11,5,-21);
  L.line([6,2.3,-21],[16,2.3,-21],5);L.note(11,2.9,-21);
  L.isle(23,-21,4.5,2,'rock');
  L.slug([21,2,-18.6],[25,2,-18.6]);
  L.cage(25,2,-23.2);
  L.note(22,3,-21);
  L.crystal(26,2,-18,0xff7af0,.8);
  L.block(23,3.3,-27,3,.6,3,{m:'wood',move:{y:1.8,s:.7}});
  L.block(23,5.6,-33,4,1,4,{m:'stone'});
  L.cage(23,6.1,-33.3);L.note(24.2,7,-34.2);
  L.bat(23,9,-33);
  L.block(29.25,1.7,-21,2.5,.6,2.5,{m:'rock',sink:true});L.block(33,1.7,-21,2.5,.6,2.5,{m:'rock',sink:true});
  L.gem(29.25,2.8,-21);L.gem(33,2.8,-21);
  L.isle(40,-21,5,2.5,'rock');
  L.bat(40,6.5,-21);L.bat(37.5,6,-24);
  L.slug([38,2.5,-17.6],[42,2.5,-17.6]);
  L.bell(36.6,2.5,-21);
  L.crate(42,2.5,-24);L.crate(43,2.5,-23,'heart');
  L.cage(43.6,2.5,-20.6);
  L.ring(40,3.3,-21,2.4,6);L.note(40,3.4,-21);
  L.isle(40,-29,1.5,3.5,'rock');L.isle(42,-33,1.5,4.5,'rock');
  L.gem(40,4.6,-29);L.gem(42,5.6,-33);
  L.shroom(2.5,1,2.5,21);L.line([2.5,9,1],[2.5,9,4],4);
  L.isle(40,-40,4,5,'rock');
  L.crystal(43,5,-41.5,0x7af0ff,.9);
  L.goal(40,5,-42.5);
  L.ring(40,5.8,-39,2.2,6);
  L.block(34.8,4.75,-40,1.6,.5,1.6,{m:'stone',tag:'garden'});L.block(32.6,4.75,-40,1.6,.5,1.6,{m:'stone',tag:'garden'});L.block(30.4,4.75,-40,1.6,.5,1.6,{m:'stone',tag:'garden'});
  L.isle(27,-40,3,5,'rock');
  L.cage(27,5,-40);L.crystal(25,5,-41.5,0xffd23d,.7);
  L.ring(27,5.8,-40,1.8,5);
  L.lockcage(2,1,-4.5);L.key(23,7.5,-32.3);
}},

'3-J':{name:'Topo Brasas',world:2,boss:'mole',theme:'volcano',start:[0,0,9],build(L){
  L.isle(0,0,13,0,'rock');
  L.rock(-11,0,-5,1.4);L.rock(10.5,0,-7,1.2);L.crystal(-9.5,0,8,0xffb03a);L.crystal(9.5,0,8.5,0xffb03a,.8);
  L.goal(0,0,0,0,true);
  L.ring(0,.8,0,10.5,12);L.crate(-6,0,6);L.crate(6,0,6);L.boss('mole');
}},

'F':{name:'Fortaleza del Barón',world:3,boss:'crow',theme:'cloud',start:[0,0,9],build(L){
  L.isle(0,0,13,0,'cloud');
  [0,1,2,3,4,5].forEach(i=>{const a=i/6*PI*2+.3;L.column(Math.cos(a)*12,Math.sin(a)*12)});
  L.goal(0,0,0,0,true);
  L.ring(0,.8,0,10.5,12);L.crate(-6,0,6);L.crate(6,0,6);L.boss('crow');
}}
};
})();
