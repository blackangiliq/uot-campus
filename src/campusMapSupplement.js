// Additional roof footprints visible on Rody's approved campus-map screenshot,
// missing from the downloaded OSM way set. Coords are the screenshot's registered
// display pixels, not GPS. None of the user's images are published in the game.
// Names only where the screenshot/zoomed map labels confirm them; heights remain
// estimates. This supplements OSM attribution, rather than claiming OSM data.
const traced=[
 // Multipolygon outer and inner member ways were present in the raw OSM
 // response but omitted from the earlier way-only extraction. Registered now.
 ['OSM-REL-11635390','مسرح الجامعة',2,true,[[425.18,590.11],[426.29,749.08],[393.19,748.94],[392.83,729.76],[372.2,730.14],[373.52,801.99],[252.19,802.78],[249.56,701.64],[235.4,701.92],[233.31,588.49]],[[[395.85,674.01],[396.08,707.83],[269.46,706.71],[269.43,674.76]],[[395.95,615.67],[395.91,644.41],[269.34,644.21],[269.39,615.44]],[[361.19,737.33],[361.76,770.02],[269.34,769.56],[269.53,736.52]]]],
 ['MAP-LEGAL','الشؤون القانونية',3,true,[[24,1044],[50,1044],[50,1036],[147,1036],[148,1136],[43,1137],[43,1109],[24,1109]]],
 ['MAP-HEALTH','المركز الصحي',2,true,[[33,1140],[102,1140],[102,1201],[33,1201]]],
 ['MAP-FOLLOWUP','قسم المتابعة',2,true,[[107,1140],[146,1140],[146,1202],[107,1202],[107,1184],[112,1183],[112,1160],[108,1158]]],
 ['OSM-REL-16698806','قسم الهندسة المدنية',3,true,[[674.76,1070.51],[538.13,1070.15],[537.69,1208.59],[674.34,1208.94]],[[[633.13,1111.86],[633.17,1168.55],[575.11,1168.59],[575.07,1111.9]]]],
 ['MAP-ROOF-51A','بناية غير مسماة',2,false,[[168,1262],[179,1262],[179,1392],[168,1392]]],
 ['MAP-ROOF-51B','بناية غير مسماة',2,false,[[181,1262],[193,1262],[193,1392],[181,1392],[182,1306],[187,1305],[187,1285],[181,1284]]],
 ['MAP-ROOF-70','بناية غير مسماة',2,false,[[420,1434],[469,1435],[469,1479],[419,1479]]],
 ['MAP-ROOF-38','بناية غير مسماة',1,false,[[527,1012],[550,1006],[559,1034],[533,1043]]],
 ['MAP-ROOF-1','بناية غير مسماة',1,false,[[456,559],[491,559],[493,593],[456,594]]],
 ['MAP-ROOF-16','بناية غير مسماة',1,false,[[812,567],[841,568],[843,600],[811,598]]],
 ['MAP-ROOF-43','بناية غير مسماة',1,false,[[180,1038],[252,1038],[252,1049],[180,1049]]],
 ['MAP-ROOF-31','بناية غير مسماة',1,false,[[31,810],[78,810],[78,824],[31,824]]],
 ['MAP-ROOF-50','بناية غير مسماة',2,false,[[142,1250],[156,1250],[156,1339],[142,1339]]],
 ['MAP-ROOF-55','بناية غير مسماة',1,false,[[206,1316],[221,1316],[220,1369],[206,1369]]]
]
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2)
export function supplementMap(scale){
 return traced.map(([id,name,levels,named,outer,holes=[]])=>({id,name,levels,named,height:null,center:[outer.reduce((s,p)=>s+p[0],0)/outer.length,outer.reduce((s,p)=>s+p[1],0)/outer.length],rings:[outer,...holes],area:(area(outer)-holes.reduce((s,h)=>s+area(h),0))*scale*scale,status:id.startsWith('OSM-REL')?'osm_relation':'user_map_trace',source:id.startsWith('OSM-REL')?'registered OpenStreetMap multipolygon':'user-approved campus map screenshot'}))
}
