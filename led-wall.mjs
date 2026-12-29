// SPDX-License-Identifier: Apache-2.0
// LED Wall Configurator 1.0. Export an editable flat section with a stable numeric ID.
export function ledWall(item,columns=1,rows=1){
  if(item?.kind!=='led'||!Number.isInteger(columns)||!Number.isInteger(rows)||
     columns<1||columns>50||rows<1||rows>20)throw RangeError('Expected an LED cabinet and a 1–50 × 1–20 layout')
  const [x,y]=item.resolution
  const [width_mm,height_mm]=item.panelSize.map(n=>Number((n*1000).toFixed(4)))
  const name=[item.brand,item.model].join(' ').replace(/[<>"'&]/g,' ')
  return {version:'1.0',sections:[{
    name,id:0,panel:{columns,rows,width_mm,height_mm},
    led_resolution:{x,y,pixel_pitch_mm:item.pitch},
    curvature:{type:'flat',angle_degrees:0,angle_offset_degrees:0},color:'#00f0ff'
  }],mesh_mode:'combined',totals:{sections:1,total_panels:columns*rows,total_pixels:columns*rows*x*y}}
}
