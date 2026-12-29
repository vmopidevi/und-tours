// Plain block numerals, drawn as thick chamfered strokes. Our own shapes: no
// font and no school lettering. Units: stroke centre lines on a 7 by 11 grid.
const c=1.9,W=7,H=11;
const G={
  0:[[[c,0],[W-c,0],[W,c],[W,H-c],[W-c,H],[c,H],[0,H-c],[0,c],1]],
  1:[[[1.1,2.5],[3.7,0],[3.7,H]],[[.6,H],[6.8,H]]],
  2:[[[0,3.3],[0,c],[c,0],[W-c,0],[W,c],[W,4.1],[0,9.2],[0,H],[W,H]]],
  3:[[[0,3.25],[0,c],[c,0],[W-c,0],[W,c],[W,4],[5.6,5.4],[W,6.8],[W,H-c],[W-c,H],[c,H],[0,H-c],[0,7.75]],[[2.4,5.4],[5.7,5.4]]],
  4:[[[5.1,H+1.37],[5.1,0],[4.3,0],[0,6.7],[0,7.9],[W+.5,7.9]]],
  5:[[[W-.2,0],[.2,0],[.2,4.7],[W-c,4.7],[W,4.7+c],[W,H-c],[W-c,H],[c,H],[0,H-c],[0,7.75]]],
  6:[[[W,3.25],[W,c],[W-c,0],[c,0],[0,c],[0,H-c],[c,H],[W-c,H],[W,H-c],[W,4.8+c],[W-c,4.8],[0,4.8]]],
  7:[[[0,2.3],[0,0],[W,0],[W,1.2],[2.7,H+1.4]]],
  8:[[[c,0],[W-c,0],[W,c],[W,3.7],[W-1.5,5.3],[1.5,5.3],[0,3.7],[0,c],1],[[1.5,5.3],[W-1.5,5.3],[W,6.9],[W,H-c],[W-c,H],[c,H],[0,H-c],[0,6.9],1]],
  9:[[[0,H-3.25],[0,H-c],[c,H],[W-c,H],[W,H-c],[W,c],[W-c,0],[c,0],[0,c],[0,6.2-c],[c,6.2],[W,6.2]]]
};
const stroke=2.75;
// Draw `text` centred on x with its top at y, `height` tall, in canvas pixels.
export function numerals(g,text,x,y,height,{fill,trim=null,trimWidth=.62,squeeze=1}){
  const s=height/(H+stroke),wide=(W+stroke)*s*squeeze,gap=s*1.35,all=text.length*wide+(text.length-1)*gap;
  const pen=(style,width)=>{
    g.strokeStyle=style;g.lineWidth=width;g.lineJoin='miter';g.miterLimit=3;g.lineCap='butt';
    [...text].forEach((d,i)=>{
      g.save();g.translate(x-all/2+i*(wide+gap)+stroke/2*s*squeeze,y+stroke/2*s);g.scale(s*squeeze,s);
      g.beginPath();g.rect(-3,-3-(width-stroke)/2+3-stroke/2,W+6+3,H+stroke+(width-stroke));g.clip();
      for(const line of G[d]){
        const closed=line.at(-1)===1,pts=closed?line.slice(0,-1):line;
        g.beginPath();
        pts.forEach(([u,v],j)=>{
          // Run open ends out by the trim so the edge wraps right around.
          if(!closed&&(j===0||j===pts.length-1)){const [a,b]=pts[j===0?1:j-1],l=Math.hypot(u-a,v-b),e=(width-stroke)/2;u+=(u-a)/l*e;v+=(v-b)/l*e}
          g[j?'lineTo':'moveTo'](u,v);
        });
        if(closed)g.closePath();g.stroke();
      }
      g.restore();
    });
  };
  if(trim)pen(trim,stroke+trimWidth*2);
  pen(fill,stroke);
}
