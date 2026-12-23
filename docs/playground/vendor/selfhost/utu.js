function oe(e,t={}){for(let n of e?.ops??[])n==="promise_then"&&(t.promise_then=an),n==="promise_catch"&&(t.promise_catch=sn);return t}var le=new WeakSet,an=(e,t)=>{e.then(t,n=>{if(!le.has(e))throw n})},sn=(e,t)=>{le.add(e),e.catch(t)};function fe(e,t={}){for(let n of e?.awaits??[])t[`await_${n}`]=on(n.startsWith("null_"));return t}function on(e=!1){return de(e?async t=>await t??null:async t=>await t)}function de(e){if(typeof WebAssembly.Suspending!="function")throw new Error("utu: `await` needs JS Promise Integration (WebAssembly.Suspending), which this host does not provide \u2014 use `.then` instead, or run on a JSPI-capable host (Chrome 126+, Safari 27+, Node 23+, Bun)");return new WebAssembly.Suspending(e)}var ce=Symbol("utu.closure");function ue(e,t={}){if(!e)return t;e.new&&(t.closure_new=e.sigs?(n,r,a,i)=>ie(n,r,a,i,e.sigs):ie),t.closure_rec=ln;for(let n of e.calls??[])t[n]=n.startsWith("closure_await_")?de(ae):ae;return t}var re=[new WeakMap,new WeakMap],C=1<<30,ie=(e,t,n,r,a)=>{let i=t==null&&!(n&2),s=i&&re[n>>>30].get(e);if(s)return s;let d=n&C?be(e):e,l=i?(...m)=>d(...m):(...m)=>d(t,...m),p=a?.[((n&~C)>>4)-1],u=p?(...m)=>{for(let y=0;y<p.length;y++){let b=p[y];if(b==="b")m[y]=m[y]?1:0;else if(b==="n")m[y]===void 0&&(m[y]=null);else if(b==="h"&&m[y]==null)throw new TypeError(`Wrong type from JavaScript: a closure's argument ${y+1} is ${m[y]}`)}return l(...m)}:l,o=n&C?n&13?(...m)=>u(...m).then(y=>n&1?!!y:n&4?y>>>0:BigInt.asUintN(64,y)):u:n&1?(...m)=>!!u(...m):n&4?(...m)=>u(...m)>>>0:n&8?(...m)=>BigInt.asUintN(64,u(...m)):u,f=(...m)=>{let y;try{return y=o(...m)}finally{globalThis.__utuWutu?.touched?.(n&C?y:void 0)}};return f[ce]=r,i&&re[n>>>30].set(e,f),f},ln=e=>e?.[ce]??null,ae=(e,...t)=>e(...t),fn={U8:"Uint8Array",I8:"Int8Array",U16:"Uint16Array",I16:"Int16Array",I32:"Int32Array",U32:"Uint32Array",I64:"BigInt64Array",U64:"BigUint64Array",F32:"Float32Array",F64:"Float64Array"};function me(e,t={}){for(let{name:r,kind:a,host:i,data:s}of e??[]){if(!i)continue;let d=Math.max(1,Math.ceil((s?s.length*3/4:0)/65536)),l=new WebAssembly.Memory({initial:d,maximum:65535}),p=globalThis[fn[a]],u=p.BYTES_PER_ELEMENT,o=f=>{let m=Math.ceil(f/65536)-l.buffer.byteLength/65536;m>0&&l.grow(m)};t[`mem_${r}`]=l,t[`mem_copy_in_${r}`]=f=>{if(typeof f=="string")return o(f.length*3),Math.floor(new TextEncoder().encodeInto(f,new Uint8Array(l.buffer)).written/u);let m=f instanceof ArrayBuffer?new Uint8Array(f):new Uint8Array(f.buffer,f.byteOffset,f.byteLength);return o(m.byteLength),new Uint8Array(l.buffer).set(m),Math.floor(m.byteLength/u)},t[`mem_view_${r}`]=(f,m)=>new p(l.buffer,f*u,m-f)}return t}function pe(e={}){return e.js_tag=WebAssembly.JSTag,e}function he(e,t){let n=t?.asyncExports??[];if(n.length===0)return e.exports;let r={...e.exports};for(let a of n)typeof r[a]=="function"&&(r[a]=be(r[a]));return r}function be(e){return Object.defineProperty(WebAssembly.promising(e),"length",{value:e.length})}function ye(e,t,n=[]){if(!t)return e;let r={Bool:p=>p!==0,U32:p=>p>>>0,U64:p=>BigInt.asUintN(64,p)},a=p=>p,i=(p,u,o,f)=>{throw new TypeError(`${p}: argument ${u+1} must be ${o}, not ${f===null?"null":o==="an integer"&&typeof f=="number"?f:typeof f}`)},s=p=>{throw new TypeError(`Wrong type from JavaScript: a Str, not ${p===null?"null":p instanceof Promise?"a Promise (await it: Promise[Str])":typeof p}`)},d=(p,u,o)=>{if(u==="Bool")return f=>!!f;if(u==="int")return f=>Number.isInteger(f)?f:i(p,o,"an integer",f);if(u==="big")return f=>typeof f=="bigint"?f:i(p,o,"a BigInt",f);if(u==="num")return f=>typeof f=="number"?f:i(p,o,"a number",f);if(u==="Str")return f=>typeof f=="string"?f:i(p,o,"a string",f);if(u==="?Str")return f=>f==null?null:typeof f=="string"?f:i(p,o,"a string or null",f);if(u==="ref")return f=>f??i(p,o,"a value",f);if(u==="cl")return f=>typeof f=="function"?f:i(p,o,"a function",f);if(u.startsWith("cl:")){let[,f,m]=u.split(":"),y=[...f].map(c=>c==="B"?h=>!!h:c==="U"?h=>h>>>0:c==="W"?h=>BigInt.asUintN(64,h):a),b=m==="b"?c=>c?1:0:m==="S"?c=>typeof c=="string"?c:s(c):m==="n"?c=>c??null:a;return c=>typeof c=="function"?(...h)=>b(c(...h.map((g,x)=>y[x](g)))):i(p,o,"a function",c)}return u==="?"?f=>f===void 0?null:f:a},l={...e};for(let[p,u]of Object.entries(t)){let o=e[p];if(typeof o!="function")continue;let f=typeof u=="string"?u:u.r,m=Array.isArray(f)?f.map(h=>r[h]??a):null,y=m?h=>h.map((g,x)=>m[x](g)):r[f]??a,b=(typeof u=="string"?[]:u.p??[]).map((h,g)=>d(p,h,g)),c=(...h)=>{for(let x=0;x<b.length;x++)h[x]=b[x](h[x]);let g=o(...h);return g instanceof Promise?g.then(y):y(g)};l[p]=n.includes(p)?(...h)=>{try{return c(...h)}catch(g){return Promise.reject(g)}}:c,Object.defineProperty(l[p],"length",{value:o.length})}return l}var se=/^(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)*import\s[^;]*;/,ge="const $utuFn = (n, f) => { if (typeof f != 'function') throw new TypeError(`${n}: @es gave ${f === null ? 'null' : typeof f}, not a function`); return f; };",xe=e=>e.includes("$utuFn(");function R(e){let t=[],n=e;for(let r=n.match(se);r;r=n.match(se))t.push(r[0].trim()),n=n.slice(r[0].length);return{imports:t,expr:n.trim()}}function W(e,t=null){let n=new Set,r=[],a=!1;for(let s of Object.values(e??{}))for(let[d,l]of Object.entries(s??{})){if(t&&!t.has(d))continue;let{imports:p,expr:u}=R(l);for(let o of p)n.add(o);a||=xe(u),r.push(`export const ${B(d)} = (
${u}
);`)}return r.length===0?"":`${(n.size?`${[...n].join(`
`)}

`:"")+(a?`${ge}

`:"")}${r.join(`

`)}
`}function B(e){return/^\d/.test(e)?`$${e}`:e}function we(e,t){let n={};for(let[r,a]of Object.entries(e??{})){n[r]={};for(let i of Object.keys(a??{})){if(!(B(i)in t))continue;let s=t[B(i)];n[r][i]=typeof s=="function"?s:()=>s}}return n}function _e(e){let t={};for(let[n,r]of Object.entries(e??{})){t[n]={};for(let[a,i]of Object.entries(r??{})){let s=new Function(`${xe(i)?ge:""}return (${i});`)();t[n][a]=typeof s=="function"?s:()=>s}}return t}var dn=/(?<=\b(?:if\b[^{};]*|else\s*))\{[^{};]*;?\s*\}/g,cn=/\b[A-Z]\w*(?:\[[^\]{}]*\])?\s*\{[^{};]*\}/g,un=/\|[^|{}]*\|\s*\{[^{};]*\}/g;function ke(e,t){let n=[];if(!mn(e))return n;let r=0,a=!1,i=[];for(let[s,d]of e.split(`
`).entries()){let l=d.length>160;if(!l&&!a&&!i.length&&(!d.includes("`")&&!d.includes("/*")||/^\s*\/\//.test(d))){r+=d.length+1;continue}let p="",u=!1;if(!d.trimStart().startsWith("\\\\"))for(let f=0;f<d.length;f++){let m=d[f],y=d[f+1],b=i.length-1;if(a)m==="*"&&y==="/"&&(a=!1,f++);else if(u)m==="\\"?f++:m==='"'&&(u=!1);else if(i[b]==="text")m==="\\"?f++:m==="`"?i.pop():m==="$"&&y==="{"&&(i.push(0),f++);else{if(m==="/"&&y==="/")break;m==="/"&&y==="*"?(a=!0,f++):m==='"'?u=!0:m==="`"?i.push("text"):b>=0?m==="{"?i[b]++:m==="}"&&i[b]--===0&&i.pop():l&&(p+=m)}}let o=()=>(p.replace(cn," ").replace(un," ").replace(dn," ").match(/[{};]/g)??[]).length;if(l&&p.trim().length>100&&o()>=5){let f=d.search(/\S/)+1;n.push({kind:"compressed-source",severity:"warning",message:"This line packs multiple statements or blocks together. Put statements and block contents on separate, indented lines; keep source readable and minify build output instead.",primary:{file:t,row:s+1,col:f,endRow:s+1,endCol:d.length+1,start:r+f-1,end:r+d.length},related:[],notes:[],fixes:[]})}r+=d.length+1}return n}function mn(e){for(let t=0,n;t<e.length;t=n+1)if(n=e.indexOf(`
`,t),n<0&&(n=e.length),n-t>160)return!0;return!1}function pn(e){return e.replace(/"[^"\n]*"|\/\/[^\n]*|\\\\[^\n]*/g,t=>t[0]==='"'?`"${" ".repeat(t.length-2)}"`:" ".repeat(t.length))}function ve(e,t){let n=e.slice(0,t).split(`
`);return{row:n.length,col:n.at(-1).length+1}}function Ie(e){let t=new Set,n=[];for(let[r,a]of e){if(!a.includes("@island")&&!a.includes("invalidate"))continue;let i=pn(a);for(let s of i.matchAll(/@island\s+"/g)){let d=s.index+s[0].length;t.add(a.slice(d,a.indexOf('"',d)))}if(!/^(std|node|npm):/.test(r))for(let s of i.matchAll(/\bwutu\s*\.\s*invalidate\s*\(\s*"/g)){let d=s.index+s[0].length-1,l=a.indexOf('"',d+1)+1;n.push({file:r,source:a,start:d,end:l,name:a.slice(d+1,l-1)})}}return n.filter(r=>!t.has(r.name)).map(({file:r,source:a,start:i,end:s,name:d})=>{let l=ve(a,i),p=ve(a,s),u=[...t].sort();return{kind:"unknown-island",severity:"warning",message:`No @island named "${d}" exists, so this invalidate refreshes nothing.${u.length?` Known islands: ${u.map(o=>`"${o}"`).join(", ")}.`:""}`,primary:{file:r,row:l.row,col:l.col,endRow:p.row,endCol:p.col,start:i,end:s},related:[],notes:[],fixes:[]}})}function Se(e){let t=null;try{t=JSON.parse(e)}catch{return null}return t?.version===1&&Array.isArray(t.types)&&t.exports&&t.names&&/^[A-Z][A-Za-z0-9_]*$/.test(t.prefix)?t:null}var T={entry:0,import:1,prelude:2,generated:3},L={normal:0,test:1,comptime:2,bench:3,analysis:4},G={none:0,size:1,speed:2},P={small:{optimize:"size",safe:!0},fast:{optimize:"speed",safe:!0},smallUnsafe:{optimize:"size",safe:!1},fastUnsafe:{optimize:"speed",safe:!1},debug:{optimize:"none",safe:!0}};var Fe=Object.freeze({builtins:["js-string"],importedStringConstants:"'"}),J=new TextDecoder,$=new TextEncoder,M=(e,t,n)=>J.decode(new Uint8Array(e.buffer,t,n-t));async function hn(e,t={}){return(await Z(e,t)).exports}async function bn(e,t,n){let r=n.mode&&Object.hasOwn(P,n.mode)?P[n.mode]:null;if(n.mode&&!r)throw new Error(`no build mode ${n.mode}: ${Object.keys(P).join(", ")}`);let{target:a="normal",optimize:i="size",debugNames:s=!1,safe:d=!1,sourceMap:l=!1,blame:p=!1,profile:u=!1,run:o=!1,luge:f=!1,packStrings:m=!1,externalCss:y=!1,hostCalls:b=!1}={...n,...r};e.set_optimize(G[i]??G.size),e.set_luge?.(f?1:0),e.set_pack_strings?.(m?1:0),e.set_node_types?.(n.nodeTypes?1:0),e.set_safe(d?1:0),e.set_debug_names(s?1:0),e.set_move_limit?.(n.moveLimit??0),e.set_source_map?.(l||p?1:0),e.set_profile?.(u?1:0),e.set_external_css?.(y?1:0),e.set_host_report?.(b?1:0),e.set_run?.(o?1:0);let c,h;try{c=await Y(e,t,n),h=await qe(e,L[a]??L.normal,n)}catch(k){if(!In(k))throw k;return c=We.get(e)??[],{wasm:null,spec:null,diagnostics:[Sn(e,c,k)],files:c}}let g=qn(e,c),x=Ve(e,c).concat(g,Vn(c),zn(e,c));return h<0||g.length?{wasm:null,spec:null,diagnostics:x,files:c}:{...H(e,h),diagnostics:x,files:c,tests:a==="test"?wn(e):[],benches:a==="bench"?gn(e):[],map:l&&e.map_count?xn(e,c):null,css:y&&e.css_count?Array.from({length:e.css_count()},(k,_)=>e.css_text(_)):[],...b&&e.host_call_count?{hostCalls:Nn(e,c)}:{},...u?{frames:yn(e,c)}:{},...o&&e.run_leaf?.()?{array:{levels:e.run_levels(),leaf:e.run_leaf()}}:{}}}function yn(e,t){let n=D(t),r=[];for(let a=0;a<e.profile_count();a++){let i=e.profile_at(a),s=i>=0?n(i):null;r.push({name:e.profile_name(a),file:s?.file.key??null,line:s?.line??null})}return r}function gn(e){let t=[];for(let n=0;n<e.bench_count();n++)t.push({export:`__bench_${n}`,name:Ee(e,e.bench_mod_start(n),e.bench_mod_end(n))+Be(M(e.src,e.bench_name_start(n),e.bench_name_end(n)))});return t}function D(e){let t=e.toSorted((r,a)=>r.offset-a.offset),n=new Map;return r=>{let a=0,i=t.length-1,s=null;for(;a<=i;){let o=a+i>>1;t[o].offset<=r?(s=t[o],a=o+1):i=o-1}if(!s||r>s.offset+s.bytes.length)return null;let d=n.get(s);if(!d){d={bytes:[0],units:[0]};let{bytes:o}=s;for(let f=0;f<o.length;f++){if(o[f]!==10&&(o[f]!==13||o[f+1]===10))continue;let m=d.bytes.at(-1);d.units.push(d.units.at(-1)+J.decode(o.subarray(m,f+1)).length),d.bytes.push(f+1)}n.set(s,d)}let l=r-s.offset;for(a=0,i=d.bytes.length-1;a<i;){let o=a+i+1>>1;d.bytes[o]<=l?a=o:i=o-1}let p=J.decode(s.bytes.subarray(d.bytes[a],l)),u=1;for(let o=0;o<p.length;o++){let f=p.charCodeAt(o);(f<56320||f>57343)&&u++}return{file:s,line:a+1,column:u,unit:p.length+1,offset:d.units[a]+p.length}}}function xn(e,t){let n=D(t),r=new Map,a=new Map,i=new Map,s=[];for(let l=0;l<e.map_count();l++){let p=e.map_start(l),u=e.map_end(l),o=`${p}:${u}`,f=r.get(o);if(!f){let b=p>=0?n(p):null,c=e.map_kind(l);a.has(c)||a.set(c,c>=0?e.node_kind_name(c):null);let h=e.map_owner_start(l);h>=0&&!i.has(h)&&i.set(h,e.map_owner_name(l)),f={file:b?.file.key??null,line:b?.line??null,column:b?.column??null,unit:b?.unit??null,start:b?.offset??null,end:b?n(u)?.offset??b.offset:null,kind:a.get(c),owner:h>=0?i.get(h):null,ownerAt:h>=0?h:null},r.set(o,f)}let m=e.map_site_start?.(l)??-1,y=m>=0?n(m):null;s.push({at:e.map_offset(l),...f,site:y&&{file:y.file.key,line:y.line,column:y.column,start:y.offset,end:n(e.map_site_end(l))?.offset??y.offset}})}let d=[];for(let l=0;l<e.map_function_count();l++){let p=e.map_function_start(l);d.push(p>=0?p:null)}return{entries:s,functions:d}}function wn(e){let t=[];for(let n=0;n<e.test_count();n++)t.push({export:`__test_${n}`,name:Ee(e,e.test_mod_start(n),e.test_mod_end(n))+Be(M(e.src,e.test_name_start(n),e.test_name_end(n)))});return t}var Ee=(e,t,n)=>t<0?"":`${M(e.src,t,n)}: `,_n={n:`
`,t:"	",r:"\r",b:"\b",f:"\f"};function Be(e){return e.slice(1,-1).replace(/\\(u[0-9a-fA-F]{4}|.)/g,(t,n)=>n.length>1?String.fromCharCode(parseInt(n.slice(1),16)):_n[n]??n)}async function Y(e,t,n,r=new Map){let{resolvePath:a=ze,stdlib:i}=n,s=async c=>(r.has(c)||r.set(c,await(n.readFile.bytes??n.readFile)(c)),r.get(c)),d=Tn(e,i),l=[...d.files];We.set(e,l);let p=new Map(d.byKey),u=[],o=!1,f=(c,h,g)=>{if(o)return;let x=$.encode(h);new Uint8Array(e.src.buffer).set(x,e.import_missing(c,x.length,g)),o=!0},m=[],y=U(e,l,p,t,await s(t),T.entry);for(let c=0;c<e.import_count();c++){let h=l[e.import_from(c)],g=M(e.src,e.import_path_start(c),e.import_path_end(c)),x=Re.test(g),k=!x&&/\.abi\.json"$/.test(g)?a(h.key,JSON.parse(g)):null;if(/^"?(npm|node):/.test(g)||k||x&&typeof i.get(g)=="function"){e.import_foreign(c),u.push({i:c,raw:g,from:h.key,abiFile:k,name:M(e.src,e.import_name_start(c),e.import_name_end(c))});continue}let _=x?g:a(h.key,JSON.parse(g)),v=p.get(_);if(v===void 0){let I=h.role===T.prelude?T.prelude:T.import;if(x){let S=i.get(_);if(typeof S!="string"){f(c,_,2);continue}v=U(e,l,p,_,S,I)}else{let S;try{S=await s(_)}catch{f(c,_,0);continue}v=U(e,l,p,_,S,I)}}e.import_bind(c,v),(m[e.import_from(c)]??=[]).push([c,v])}let b=vn(m,y);return b&&f(b[0],l[b[1]].key,1),await En(e,u,n,s)?(l.diagnostics=e.resolve(),await Rn(e,t,l,n),await kn(e),l):Y(e,t,n,r)}function vn(e,t){let n=[],r=[[t,0]];for(n[t]=1;r.length;){let a=r.at(-1),i=e[a[0]]?.[a[1]++];if(!i){n[a[0]]=2,r.pop();continue}if(n[i[1]]===1)return i;n[i[1]]||(n[i[1]]=1,r.push([i[1],0]))}return null}async function kn(e){let t=e.wat_count();if(t===0)return;let{assembleWat:n}=await import("./assemble-EOXNQ5ET.js"),r=s=>e.node_kind_name(new Uint8Array(e.node_kind.buffer)[s]),a=s=>{let d=new Int32Array(e.node_child.buffer),l=new Int32Array(e.node_next.buffer),p=[];for(let u=d[s];u>=0;u=l[u])p.push(u);return p},i=s=>{let d=new Int32Array(e.node_first.buffer)[s],l=new Int32Array(e.node_last.buffer)[s];return M(e.src,new Int32Array(e.tok_start.buffer)[d],new Int32Array(e.tok_end.buffer)[l-1])};for(let s=0;s<t;s++){let d=a(e.wat_function(s)),l=d.filter(m=>r(m)==="param_list").flatMap(a).map(m=>{let[y,b]=[a(m)[0],a(m).at(-1)];return{name:i(y),type:i(b)}}),p=d.find(m=>r(m)==="return_type"),u=r(a(p)[0])==="void_type"?"void":i(p),o=d.some(m=>r(m)==="self_param")||r(a(p)[0])==="yield_type",f=n({params:l,result:u,method:o,text:M(e.src,e.wat_text_start(s),e.wat_text_end(s))});if(f.code){let m=e.wat_set(s,f.code.length);new Uint8Array(e.wat_bytes.buffer).set(f.code,m)}else{let{message:m,start:y,end:b}=f.error,c=$.encode(m),h=e.wat_fail(s,y??-1,b??-1,c.length);new Uint8Array(e.src.buffer).set(c,h)}}}var Re=/^[a-z][a-zA-Z0-9_]*:[A-Za-z][a-zA-Z0-9_]*$/;function U(e,t,n,r,a,i){let s=typeof a=="string"?$.encode(a):new Uint8Array(a),d=typeof a=="string"?a:new TextDecoder("utf-8",{ignoreBOM:!0}).decode(s),l=e.file_add(s.length,i);return r.startsWith("std:")&&e.file_mark_std?.(l),new Uint8Array(e.src.buffer).set(s,e.file_offset(l)),Ae(e,t,l),t.push({key:r,role:i,text:d,offset:e.file_offset(l),bytes:s}),n.set(r,l),t.parsing=!0,e.file_parse(l),t.parsing=!1,Ae(e,t,e.file_count()),l}function Ae(e,t,n){for(;t.length<n;){let r=t.length;t.push({key:`<generated ${r}>`,role:T.generated,text:"",offset:e.file_offset(r),bytes:new Uint8Array(0)})}}var We=new WeakMap;function In(e){return e instanceof RangeError&&/call stack/i.test(e.message)}function Sn(e,t,n){let r={kind:"nested-too-deeply",code:"nested-too-deeply",severity:"error",file:null,message:"Program nested too deeply",notes:["The compiler recurses on nesting; split the expression, or the chain, into smaller ones."]},a=t.parsing?e.parse_deepest_at?.()??-1:-1;a<0&&(a=An(e,t));let i=a<0?null:t.findLast(d=>d.offset<=a&&a<=d.offset+d.bytes.length);if(!i)return{...r,message:`${r.message} (${n.message})`};let s=j(i,a,a);return{...r,file:i.key,...s,end:s.start+1,label:"nested too deeply",message:`${r.message} (at about line ${s.line})`}}function An(e,t){let n,r,a,i,s;try{s=e.node_count(),[n,r,a]=["node_child","node_next","node_first"].map(b=>new Int32Array(e[b].buffer,0,s)),i=new Int32Array(e.tok_start.buffer)}catch{return-1}let d=t.filter(b=>b.role===T.entry||b.role===T.import),l=b=>d.some(c=>c.offset<=b&&b<c.offset+c.bytes.length),p=new Uint8Array(s);for(let b=0;b<s;b++)for(let c=n[b];c>=0&&c<s&&!p[c];c=r[c])p[c]=1;let u=new Int32Array(s),o=-1,f=-1,m=0;for(let b=0;b<s;b++){if(p[b]||!l(i[a[b]]))continue;let c=[b];for(;c.length;){let h=c.pop(),g=0;for(let x=n[h];x>=0&&x<s;x=r[x])u[x]=u[h]+1,c.push(x),g++;(o<0||u[h]>u[o])&&(o=h),g>m&&(m=g,f=h)}}let y=o>=0&&u[o]>=200?o:f;return y<0?-1:i[a[y]]}var Te=new WeakMap;function Ue(e){let t=Te.get(e);if(!t){let n=e.map(s=>$.encode(JSON.stringify(s))),r=new Int32Array(n.length),a=new Uint8Array(n.reduce((s,d)=>s+d.length+1,1)),i=0;a[i++]=91,n.forEach((s,d)=>{d>0&&(a[i++]=44),r[d]=i,a.set(s,i),i+=s.length}),a[i++]=93,t={bytes:a.subarray(0,i),offsets:r},Te.set(e,t)}return t}var Me=new WeakMap;function Ne(e){let t=Me.get(e);return t||Me.set(e,t={docs:new Map,views:new Map,wanted:new Set,prelude:null,rebuild:!1}),t}function Tn(e,t){let n=Ne(e);if(!n.rebuild&&(!e.sealed||e.sealed())&&n.prelude?.files.every(a=>t.get(a.key)===a.text))return e.reset_keep(),n.prelude;e.reset(),n.docs.clear(),n.views.clear();for(let a of n.wanted){let i=Fn(e,a,$n(e,a,n.docs));n.views.set(a,e.abi_resident_view(i.doc,i.at))}return n.prelude=Mn(e,t),e.seal(),n.rebuild=!1,n.prelude}function Mn(e,t){let n=[],r=new Map,a=t.get("std:Prelude");if(typeof a!="string")return{files:n,byKey:r};U(e,n,r,"std:Prelude",a,T.prelude);for(let s=0;s<e.import_count();s++){let d=M(e.src,e.import_path_start(s),e.import_path_end(s)),l=t.get(d);!Re.test(d)||typeof l!="string"||e.import_bind(s,r.get(d)??U(e,n,r,d,l,T.prelude))}let i=t.get("std:JsonRuntime");if(typeof i=="string"&&e.json_runtime_room){let s=$.encode(i),d=e.json_runtime_room(s.length);new Uint8Array(e.src.buffer).set(s,d)}return{files:n,byKey:r}}function Oe(e,t){let n=e.abi_room(t.length);return new Uint8Array(e.src.buffer).set(t,n),n}var je=new WeakMap;function jn(e){let t=je.get(e);if(!t){let{prefix:n,moduleSpecifier:r,exports:a,names:i,mutableGlobals:s,exportAssignment:d}=e;t={document:Ue(e.types),view:$.encode(JSON.stringify({prefix:n,moduleSpecifier:r,exports:a,names:i,mutableGlobals:s,exportAssignment:d}))},je.set(e,t)}return t}function $n(e,t,n){if(!n.has(t.document)){let{bytes:r,offsets:a}=t.document,i=Oe(e,r);e.abi_offsets_room(a.length),new Int32Array(e.abi_offsets.buffer,0,a.length).set(a),n.set(t.document,e.abi_doc_at(i,a.length))}return n.get(t.document)}function Fn(e,t,n){return{doc:n,at:Oe(e,t.view)}}async function En(e,t,{stdlib:n,resolvePackage:r},a){let i=Ne(e),s=[],d=!1;for(let{i:l,raw:p,from:u,abiFile:o,name:f}of t){let m;try{let y=o?Bn(await a(o)):/^"?(npm|node):/.test(p)?await r(JSON.parse(p),{prefix:f,from:u}):await n.get(p)();m=y.document?y:jn(y.abi??y)}catch{continue}i.views.has(m)||(i.wanted.add(m),i.rebuild=!0,d=!0),s.push([l,m])}if(d)return!1;for(let[l,p]of s)e.abi_bind(l,i.views.get(p));return!0}var K=new Map;function Bn(e){let t=typeof e=="string"?e:J.decode(e);K.has(t)||K.set(t,Se(t));let n=K.get(t);if(!n)throw new Error("Invalid declaration ABI");return n}async function Rn(e,t,n,{resolvePath:r=ze,readBinaryFile:a}){for(let i=0;i<e.embed_files();i++){let s=M(e.src,e.embed_path_start(i),e.embed_path_end(i)),d=e.embed_file?n[e.embed_file(i)]?.key??t:t,l;try{l=await a(r(d,s))}catch{e.embed_fail(i);continue}let p=e.embed_set(i,l.length);new Uint8Array(e.embed_bytes.buffer).set(l,p)}}async function qe(e,t,n={}){let r=e.comptime_mems();for(let a=0;a<=r;a++){let i=[];for(let o=0;o<r;o++)(e.comptime_waiting?e.comptime_waiting(o):a===0)&&i.push(o);if(i.length===0)break;let s=e.compile_program(L.comptime);if(s<0)return-1;let d=i.filter(o=>!e.comptime_can_run||e.comptime_can_run(o));if(d.length===0){for(let o of i)e.comptime_cycle(o);break}let{wasm:l,spec:p}=H(e,s),{exports:u}=await Z(l,p,n);for(let o of d){let f=e.comptime_name(o),m;try{m=await u[`__comptime_run_${f}`]()}catch(c){e.comptime_fail(o,u.__comptime_fuel?.value===0?8:Un(c));continue}let y=new Uint8Array(u[`__comptime_${f}`].buffer,0,m*e.comptime_value_size(o)).slice(),b=e.comptime_set(o,m);new Uint8Array(e.comptime_bytes.buffer).set(y,b)}}return Wn(e,e.compile_program(t))}async function Wn(e,t){if(t<0||!e.user_ir_count?.())return t;try{return await WebAssembly.compile(new Uint8Array(e.out.buffer,0,t).slice(),Fe),t}catch(n){if(!(n instanceof WebAssembly.CompileError))throw n;let r=$.encode(String(n.message).replace(/^WebAssembly\.\w+(\(\): | doesn't validate: )/,"")),a=e.ir_invalid_room(r.length);return new Uint8Array(e.src.buffer).set(r,a),e.ir_invalid_report(a,r.length),-1}}function Un(e){let t=String(e?.message??e);return!(e instanceof WebAssembly.RuntimeError)&&!/call stack|recursion/i.test(t)?7:/out of bounds/i.test(t)?1:/unreachable/i.test(t)?2:/divi.*zero|by zero/i.test(t)?3:/overflow/i.test(t)&&!/stack/i.test(t)?4:/null/i.test(t)?5:/call stack|recursion|stack/i.test(t)?6:0}function H(e,t){let n=new Uint8Array(e.out.buffer,0,t).slice(),r=e.host_json_size(),a=r?JSON.parse(M(e.host_json,0,r)):{};return{wasm:n,spec:a}}function Nn(e,t){let n=new Map;for(let r=0;r<e.host_call_count();r++){let a=t[e.host_call_file(r)];if(!a)continue;let i={file:a.key,...j(a,e.host_call_start(r),e.host_call_end(r)),glue:e.host_call_glue(r),inLoop:!!e.host_call_in_loop?.(r)};n.set(`${i.file}\0${i.start}\0${i.glue}`,i)}return[...n.values()].sort((r,a)=>r.file<a.file?-1:r.file>a.file?1:r.start-a.start)}function Ve(e,t){let n=[],r=new Set;for(let a=0;a<e.diagnostic_count();a++){let i=e.diagnostic_file(a),s=`${i}\0${e.diagnostic_start(a)}\0${e.diagnostic_end(a)}\0${e.diagnostic_message(a)}`;if(r.has(s))continue;r.add(s);let d=i>=0?t[i]:null,l={kind:e.diagnostic_kind(a),message:e.diagnostic_message(a),severity:"error",file:d?.key??null};if(d&&Object.assign(l,j(d,e.diagnostic_start(a),e.diagnostic_end(a))),e.diagnostic_code){l.code=e.diagnostic_code(a).replace(/(?<=[a-z0-9])(?=[A-Z])/g,"-").toLowerCase();for(let p=0;p<e.diagnostic_extras(a);p++){let u=Cn[e.diagnostic_extra_kind(a,p)],o=e.diagnostic_extra_text(a,p);if(u==="note")(l.notes??=[]).push(o);else if(u==="label"){l.label=o;let f=e.diagnostic_extra_start(a,p),m=e.diagnostic_extra_end(a,p);d&&(f!==e.diagnostic_start(a)||m!==e.diagnostic_end(a))&&(l.focus=j(d,f,m))}else{let f=t[e.diagnostic_extra_file(a,p)];if(!f)continue;let m={file:f.key,...j(f,e.diagnostic_extra_start(a,p),e.diagnostic_extra_end(a,p))};u==="fix"?l.fix={...m,text:o,label:e.diagnostic_extra_label(a,p)}:(l.related??=[]).push({...m,role:u,label:o})}}}e.diagnostic_default_label&&l.label==null&&l.file&&(l.label=e.diagnostic_default_label(a)),n.push(l)}return n}var On=(async()=>{}).constructor;function qn(e,t){if(!e.dsl_count)return[];let n=t.toSorted((i,s)=>i.offset-s.offset),r=i=>n.findLast(s=>s.offset<=i&&i<=s.offset+s.bytes.length)??null,a=[];for(let i=0;i<e.dsl_count();i++){let s=e.es_body_start(i);if(s<0)continue;let{expr:d}=R(M(e.src,s,e.es_body_end(i))),l=`return (
${d}
);`,p=null;try{new Function(l)}catch(o){if(!(o instanceof SyntaxError))continue;try{new On(l)}catch(f){f instanceof SyntaxError&&!/import\.meta/.test(f.message)&&(p=f)}}let u=p&&r(e.dsl_site_start(i));u&&a.push({kind:"es-syntax",code:"es-syntax",message:`@es body is not JavaScript: ${p.message}`,severity:"error",file:u.key,...j(u,e.dsl_site_start(i),e.dsl_site_end(i)),label:"here"})}return a}function Vn(e){let t=e.filter(r=>!/^(std|node|npm):/.test(r.key));return[...t.flatMap(r=>ke(r.text,r.key)),...Ie(t.map(r=>[r.key,r.text]))].map(({kind:r,message:a,primary:i})=>({kind:r,message:a,severity:"warning",file:i.file,start:i.start,end:i.end,line:i.row,column:i.col}))}function zn(e,t){let n=t.find(a=>a.role===T.entry),r=a=>n.text.slice(a.start,a.end);return Array.from({length:e.unchecked_count?.()??0},(a,i)=>{let s=j(n,e.unchecked_start(i),e.unchecked_end(i)),d=r(j(n,e.unchecked_mod_start(i),e.unchecked_mod_end(i))),l=r(s).startsWith("&")?d+r(s).slice(1):`${d}.${r(s)}`;return{kind:"unchecked-generic",code:"unchecked-generic",severity:"warning",file:n.key,...s,message:`${l} is never checked: it is generic, and nothing here uses it`,notes:["call it in a test block"]}})}var Cn=["label","expected","found","related","note","fix"];function j(e,t,n){let{units:r,lines:a}=Pn(e),i=o=>r[Math.min(Math.max(0,o-e.offset),r.length-1)],s=i(t),d=i(n),l=0,p=a.length-1;for(;l<p;){let o=l+p+1>>1;a[o]<=s?l=o:p=o-1}let u=1;for(let o=a[l];o<s;o++){let f=e.text.charCodeAt(o);(f<56320||f>57343)&&u++}return{start:s,end:d,line:l+1,column:u}}var $e=new WeakMap;function Pn(e){let t=$e.get(e);if(!t){let{bytes:n,text:r}=e,a=new Uint32Array(n.length+1),i=0;for(let d=0;d<n.length;d++){a[d]=i;let l=n[d];(l&192)!==128&&(i+=l>=240?2:1)}a[n.length]=i;let s=[0];for(let d=0;d<r.length;d++){let l=r.charCodeAt(d);(l===10||l===13&&r.charCodeAt(d+1)!==10)&&s.push(d+1)}t={units:a,lines:s},$e.set(e,t)}return t}async function Z(e,t={},{loadGlue:n=null,profiler:r=null,wrap:a=null}={}){let i=e instanceof WebAssembly.Module?e:await WebAssembly.compile(e,Fe),s=t.es??{},d=W(s),l=d?n?we(s,await n(d)):_e(s):{};r&&(l.profile=r.imports),t.closures&&(l.utu=ue(t.closures,l.utu??{})),t.mems&&(l.utu=me(t.mems,l.utu??{})),t.promises&&(l.utu=oe(t.promises,l.utu??{}),l.utu=fe(t.promises,l.utu)),WebAssembly.Module.imports(i).some(o=>o.module==="utu"&&o.name==="js_tag")&&(l.utu=pe(l.utu??{})),a?.(l);let p=await WebAssembly.instantiate(i,l),u=ye(he(p,t.promises),t.exports,t.promises?.asyncExports);return{module:i,instance:p,exports:r?r.attach(p,u):u}}function ze(e,t){if(/^[a-z]+:\/\//i.test(e))return new URL(t,e).href;let n=e.split("/").slice(0,-1);for(let r of t.split("/"))r===".."?n.pop():r!=="."&&n.push(r);return n.join("/")}function X(e,t){if(!e.query_open)throw new Error("programIndex needs the tools (loadNodeCompiler): the compiler has no queries");e.query_open(t.map(i=>i.key).join(`
`));let n=new Map(t.map((i,s)=>[i.key,s])),r=i=>i==null?-1:n.get(i)??-2,a=i=>JSON.parse(i);return{at:i=>a(e.query_at(i)),declarationAt:(i,s)=>e.query_declaration_at(r(i),s),definition:i=>a(e.query_definition(i)),references:(i,{includeDeclaration:s=!0}={})=>a(e.query_references(i,s?1:0)),kind:i=>e.decl_kind_name(i),declarations:(i=null)=>a(e.query_declarations(r(i))),names:i=>a(e.query_names(r(i))),explainAt:(i,s)=>a(e.query_explain(r(i),s)),explainHover:(i,s)=>e.query_explain_hover(r(i),s)||null,typeTrace(i,s){return this.explainAt(i,s)?.trace??[]},inlayHints:i=>a(e.query_inlay_hints(r(i))),prepareCallHierarchy:(i,s)=>a(e.query_prepare_calls(r(i),s)),incomingCalls:i=>a(e.query_incoming_calls(i)),outgoingCalls:i=>a(e.query_outgoing_calls(i)),text(i){let s=t[n.get(i.file)];return s?s.text.slice(i.start,i.end):""},hover:(i,s)=>a(e.query_hover(r(i),s)),linkedReferences:(i,s=!0,d="")=>a(e.query_linked_references(i,s?1:0,d)),rootDefinition:i=>a(e.query_root_definition(i)),highlights:(i,s)=>a(e.query_highlights(r(i),s)),rename:(i,s)=>a(e.query_rename(r(i),s)),entryPoint:(i,s)=>e.query_entry_point(r(i),s)===1,bindings:i=>a(e.query_bindings(r(i))),declarationNamed:(i,s,d=!1)=>e.query_declaration_named(r(i),s,d?1:0),symbols:i=>a(e.query_symbols(r(i))),semanticTokens:i=>a(e.query_semantic(r(i))),completionStart:(i,s)=>e.query_completion_start(r(i),s),completions:(i,s,d)=>a(e.query_completions(r(i),s,d))}}function Ln(e,t){let n=new Map,r,a=d=>(n.has(d)||n.set(d,(async()=>{let[l,p]=await Promise.all([t(`${d}.types.json`),t(`${d}.offsets`)]);return{bytes:l,offsets:Jn(p)}})()),n.get(d)),i=new Map(e),s=new Map;for(let d of["std:Browser","std:JS","std:Web","std:Worker"])typeof e.get(d)=="function"&&i.set(d,()=>(s.has(d)||s.set(d,(async()=>{r??=JSON.parse(new TextDecoder().decode(await t("catalog.json")));let{document:l,view:p}=r[d],[u,o]=await Promise.all([a(l),t(`${p}.view.json`)]);return{document:u,view:o}})()),s.get(d)));return i}function Jn(e){let t=new DataView(e.buffer,e.byteOffset,e.byteLength),n=new Int32Array(e.byteLength/4);for(let r=0;r<n.length;r++)n[r]=t.getInt32(r*4,!0);return n}function Dn(e){let t=0;for(let n of e){let r=n.codePointAt(0);if(n==="	")t+=4;else{if(r>=768&&r<=879||r>=8203&&r<=8207||r>=65024&&r<=65039)continue;r>=4352&&r<=4447||r>=11904&&r<=42191||r>=44032&&r<=55203||r>=63744&&r<=64255||r>=65072&&r<=65103||r>=65280&&r<=65376||r>=65504&&r<=65510||r>=127744&&r<=128591||r>=129280&&r<=129535||r>=131072&&r<=262141?t+=2:t+=1}}return t}var Ce={dark:{bg:[18,20,26],fg:[215,218,224],dim:[118,124,138],rail:[62,67,80],error:[255,107,107],warning:[245,185,66],trap:[199,146,234],expected:[108,182,255],found:[240,166,74],related:[154,163,178],add:[95,211,141],del:[255,123,123],keyword:[179,157,243],string:[158,206,106],number:[232,169,106],type:[125,207,255],function:[130,170,255],comment:[100,108,122],dsl:[158,206,106]},light:{bg:[253,252,249],fg:[43,46,54],dim:[128,133,144],rail:[200,196,186],error:[214,58,58],warning:[183,121,31],trap:[142,68,173],expected:[31,111,209],found:[184,98,11],related:[107,114,128],add:[31,138,76],del:[192,57,43],keyword:[124,77,204],string:[77,124,15],number:[180,83,9],type:[14,116,144],function:[37,99,235],comment:[156,163,175],dsl:[77,124,15]}};function Kn(e=globalThis.process?.env??{}){if(e.UTU_THEME==="light"||e.UTU_THEME==="dark")return e.UTU_THEME;let t=Number(e.COLORFGBG?.split(";").pop());return t===7||t===15?"light":"dark"}function Gn(e=globalThis.process?.env??{}){return/truecolor|24bit/i.test(e.COLORTERM??"")||["iTerm.app","WezTerm","vscode","ghostty","kitty"].includes(e.TERM_PROGRAM)}function Yn([e,t,n]){let r=o=>o<48?0:o<115?1:Math.min(5,Math.floor((o-35)/40)),a=16+36*r(e)+6*r(t)+r(n),i=o=>o===0?0:55+o*40,s=(i(r(e))-e)**2+(i(r(t))-t)**2+(i(r(n))-n)**2,d=Math.round(((e+t+n)/3-8)/10),l=232+Math.max(0,Math.min(23,d)),p=8+10*(l-232);return(p-e)**2+(p-t)**2+(p-n)**2<s?l:a}function Hn({color:e=!1,theme:t=Kn(),truecolor:n=Gn()}={}){let r=Ce[t]??Ce.dark,a=(d,l)=>n?`\x1B[${d};2;${l.join(";")}m`:`\x1B[${d};5;${Yn(l)}m`,i=(d,l)=>d.map((p,u)=>Math.round(r.bg[u]+(p-r.bg[u])*l)),s=!!e;return{on:s,palette:r,fg:d=>s?a(38,d):"",bg:d=>s?a(48,d):"",tint:(d,l)=>s?a(48,i(d,l)):"",bold:s?"\x1B[1m":"",italic:s?"\x1B[3m":"",strike:s?"\x1B[9m":"",reset:s?"\x1B[0m":"",paint(d,l){return s?`${a(38,d)}${l}\x1B[0m`:l}}}function Zn(e,t,n,r){let a=t.toUpperCase(),i=e.palette[t]??e.palette.error,d=[`${e.on?`${e.bg(i)}${e.fg(e.palette.bg)}${e.bold} ${a} ${e.reset}`:` ${a} `} ${e.bold}${n}${e.reset}`];return r&&d.push(`${" ".repeat(a.length+3)}${e.paint(e.palette.dim,r)}`),d}function Xn(e,t){return(t??[]).map(n=>`  ${e.paint(e.palette.dim,"note")}  ${n}`)}var Qn={primary:.32,expected:.24,found:.24,related:.2};function et(e,t,{color:n=!1,relative:r=d=>d,highlight:a=null,theme:i,truecolor:s}={}){let d=Hn({color:n,theme:i,truecolor:s}),l=new Map;return e.map(p=>nt(p,t,d,r,a,l)).join(`

`)}function Pe(e,t){let n=t.get(e);if(!n){n=[0];for(let r of e.matchAll(/\r\n?|\n/g))n.push(r.index+r[0].length);t.set(e,n)}return n}function Q(e,t){let n=0,r=e.length-1;for(;n<r;){let a=n+r+1>>1;e[a]<=t?n=a:r=a-1}return n}function nt(e,t,n,r,a,i){let s=e.severity??"error",d=n.palette[s]??n.palette.error,l=e.code??e.kind??"",p=e.focus??e,u=e.file!=null?`${r(e.file)}${p.line!=null?`:${p.line}:${p.column}`:""}`:"",o=Zn(n,s,e.message,[l,u].filter(Boolean).join(" \xB7 ")),f=[];e.file!=null&&e.start!=null&&t.get(e.file)!=null&&f.push({file:e.file,start:e.focus?.start??e.start,end:e.focus?.end??e.end,role:"primary",label:e.label});for(let h of e.related??[])t.get(h.file)!=null&&f.push({file:h.file,start:h.start,end:h.end,role:h.role,label:h.label});let y=[...new Set(f.map(h=>h.file))].map(h=>tt(t.get(h),Pe(t.get(h),i),h,f.filter(g=>g.file===h),e.file===h)),b=Math.max(2,...y.flatMap(h=>h.rows.filter(g=>g.line!=null).map(g=>String(g.line+1).length))),c=h=>`${n.paint(n.palette.dim,String(h??"").padStart(b))} ${n.paint(n.palette.rail,"\u2502")} `;for(let h of y){o.push(""),h.file!==e.file&&o.push(`${" ".repeat(b)} ${n.paint(n.palette.rail,"\u256D\u2500")} ${n.paint(n.palette.dim,r(h.file))}`);for(let g of h.rows){if(g.gap){o.push(`${" ".repeat(b)} ${n.paint(n.palette.rail,"\u2506")}`);continue}o.push(c(g.line+1)+rt(g,h,n,d,a));for(let x of it(g,n,d))o.push(c()+x)}}return e.notes?.length&&o.push("",...Xn(n,e.notes)),e.fix&&t.get(e.fix.file??e.file)!=null&&o.push("",...at(e.fix,t.get(e.fix.file??e.file),i,n,c,b)),o.join(`
`)}function tt(e,t,n,r,a){let i=u=>e.slice(t[u],t[u+1]??e.length).replace(/\r?\n?$/,""),s=new Set;for(let u of r){u.first=Q(t,u.start),u.last=Math.max(u.first,Q(t,Math.max(u.start,u.end-1)));for(let o=u.first;o<=u.last;o++)(u.last-u.first+1<=6||o<u.first+2||o>u.last-2)&&s.add(o)}let d=r.find(u=>u.role==="primary");if(d&&a){for(let u=Math.max(0,d.first-2);u<=Math.min(t.length-1,d.last+2);u++)s.add(u);for(;s.size>1&&!i(Math.max(...s)).trim()&&Math.max(...s)>d.last;)s.delete(Math.max(...s))}let l=[],p=null;for(let u of[...s].sort((o,f)=>o-f)){p!=null&&u>p+1&&l.push({gap:!0}),p=u;let o=i(u),f=r.filter(m=>m.first<=u&&u<=m.last).map(m=>{let y=u===m.first?m.start-t[u]:o.length-o.trimStart().length,b=u===m.last?Math.min(o.length,Math.max(y+1,m.end-t[u])):o.length;return{mark:m,from:y,to:Math.max(b,y+(o.length>y?1:0)),drawn:u===m.first}});if(o.length>240){let m=Math.min(o.length,...f.map(x=>x.from)),y=Math.min(Math.max(m+1,...f.map(x=>x.to)),m+240),b=Math.max(0,m-80),c=Math.min(o.length,y+80),h=b>0?"\u2026":"",g=x=>Math.min(Math.max(x,b),c)-b+h.length;l.push({line:u,raw:h+o.slice(b,c)+(c<o.length?"\u2026":""),offset:t[u]+b-h.length,marks:f.map(x=>({...x,from:g(x.from),to:Math.max(g(x.to),g(x.from)+1)}))});continue}l.push({line:u,raw:o,offset:t[u],marks:f})}return{file:n,rows:l}}function rt(e,t,n,r,a){let i=e.raw,s=f=>f.replace(/\t/g,"    ");if(!n.on)return s(i);let d=a?a(t.file,e.offset,e.offset+i.length):[],l=new Array(i.length).fill(null);for(let{mark:f,from:m,to:y}of e.marks)for(let b=m;b<y&&b<i.length;b++)l[b]=f.role;let p=new Array(i.length).fill(null);for(let f of d)for(let m=Math.max(0,f.start-e.offset);m<Math.min(i.length,f.end-e.offset);m++)p[m]=f.class;let u="",o=0;for(;o<i.length;){let f=o+1;for(;f<i.length&&l[f]===l[o]&&p[f]===p[o];)f++;let m=l[o],y=p[o],b=n.palette[y]??n.palette.fg,c=(m?n.tint(m==="primary"?r:n.palette[m],Qn[m]):"")+(m==="primary"?n.bold:"")+(y==="comment"||y==="parameter"?n.italic:"")+n.fg(y==="comment"?n.palette.comment:b);u+=`${c}${s(i.slice(o,f))}${n.reset}`,o=f}return u}function it(e,t,n){let r=e.marks.filter(l=>l.drawn).sort((l,p)=>l.from-p.from);if(!r.length)return[];let a=l=>Dn(e.raw.slice(0,l)),i=l=>l.mark.role==="primary"?n:t.palette[l.mark.role],s=[];if(!t.on){let l="",p=0;for(let u of r){let o=a(u.from),f=Math.max(o+1,a(u.to));o<p||(l+=" ".repeat(o-p)+(u.mark.role==="primary"?"\u2501":"\u2500").repeat(f-o),p=f)}s.push(l)}let d=r.filter(l=>l.mark.label);for(let l=d.length-1;l>=0;l--){let p="",u=0;for(let f=0;f<l;f++){let m=a(d[f].from);p+=" ".repeat(Math.max(0,m-u))+t.paint(i(d[f]),"\u2502"),u=m+1}let o=a(d[l].from);p+=" ".repeat(Math.max(0,o-u))+t.paint(i(d[l]),"\u2570\u2500")+" "+d[l].mark.label,s.push(p)}return s}function at(e,t,n,r,a){let i=t.slice(0,e.start),s=Math.max(i.lastIndexOf(`
`),i.lastIndexOf("\r"))+1,d=t.slice(e.end).search(/[\r\n]/),l=d<0?t.length:e.end+d,p=t.slice(s,e.start),u=t.slice(e.end,l),o=p.length>240?"\u2026"+p.slice(-80):p,f=u.length>240?u.slice(0,80)+"\u2026":u,m=o+t.slice(e.start,e.end)+f,y=o+e.text+f,b=Q(Pe(t,n),s)+(t[s-1]==="\r"&&t[s]===`
`?2:1),c=[`  ${r.paint(r.palette.add,`${r.bold}fix`)}   ${e.label??""}`];return r.on?(st(m,y).map(x=>x.k==="="?r.paint(r.palette.fg,x.t):x.k==="+"?`${r.tint(r.palette.add,.28)}${r.fg(r.palette.add)}${x.t}${r.reset}`:`${r.fg(r.palette.del)}${r.strike}${x.t}${r.reset}`).join("").split(/\r\n?|\n/).forEach((x,k)=>c.push(a(b+k)+x)),c):(y.split(/\r\n?|\n/).forEach((x,k)=>c.push(a(b+k)+x)),c)}function st(e,t){let n=f=>f.match(/[A-Za-z0-9_]+|\s+|./gs)??[],r=n(e),a=n(t),i=r.length,s=a.length,d=Array.from({length:i+1},()=>new Uint16Array(s+1));for(let f=i-1;f>=0;f--)for(let m=s-1;m>=0;m--)d[f][m]=r[f]===a[m]?d[f+1][m+1]+1:Math.max(d[f+1][m],d[f][m+1]);let l=[],p=(f,m)=>{let y=l[l.length-1];y?.k===f?y.t+=m:l.push({k:f,t:m})},u=0,o=0;for(;u<i&&o<s;)r[u]===a[o]?(p("=",r[u]),u++,o++):d[u+1][o]>=d[u][o+1]?p("-",r[u++]):p("+",a[o++]);for(;u<i;)p("-",r[u++]);for(;o<s;)p("+",a[o++]);return l}function ot(e,t=null){if(!t)return W(e.es??{});let{firsts:n}=Je(e,Le(t));return W(e.es??{},new Set(n.values()))}var Le=e=>WebAssembly.Module.imports(new WebAssembly.Module(e,ct));function Je(e,t){let n=new Set(t.filter(i=>i.module==="es").map(i=>i.name)),r=Object.entries(Object.assign({},...Object.values(e.es??{}))).filter(([i])=>n.has(i)),a=new Map;for(let[i,s]of r)a.has(s)||a.set(s,i);return{fields:r,firsts:a}}function lt(e,t,{runtime:n,glue:r,wasm:a,streaming:i=!1}){let s=Le(t),d=new Set,l=_=>(d.add(_),_),p=[],u=[],{fields:o,firsts:f}=Je(e,s);if(r&&o.length){let _=!1,v=o.map(([,S])=>{let A=B(f.get(S));return dt(R(S).expr)?A:(_=!0,`$utuValue(${A})`)});p.push(`import { ${[...f.values()].map(B).join(", ")} } from ${JSON.stringify(r)};`),_&&p.push("const $utuValue = value => typeof value === 'function' ? value : () => value;");let I=o.every(([S],A)=>S===String(A));u.push(`es: ${I?`[${v.join(", ")}]`:`{ ${o.map(([S],A)=>`${S}: ${v[A]}`).join(", ")} }`}`)}let m=[];for(let{module:_,name:v}of s)_==="utu"&&(v==="closure_new"?m.push(e.closures?.sigs?`closure_new:(a,b,c,d)=>${l("closureNew")}(a,b,c,d,${JSON.stringify(e.closures.sigs)})`:`closure_new: ${l("closureNew")}`):v==="closure_rec"?m.push(`closure_rec: ${l("closureRec")}`):v.startsWith("closure_call_")?m.push(`${v}: ${l("closureApply")}`):v.startsWith("closure_await_")?m.push(`${v}: ${l("suspending")}(${l("closureApply")})`):v==="promise_then"?m.push(`promise_then: ${l("promiseThen")}`):v==="promise_catch"?m.push(`promise_catch: ${l("promiseCatch")}`):v.startsWith("await_")?m.push(`${v}: ${l("awaitImport")}(${v.startsWith("await_null_")?"true":""})`):v==="js_tag"&&m.push("js_tag:WebAssembly.JSTag"));if(m.length||e.mems){let _=`{${m.join(",")}}`;u.push(`utu: ${e.mems?`${l("memoryImports")}(${JSON.stringify(e.mems)}, ${_})`:_}`)}let y=e.promises?.asyncExports??[],b="instance.exports",c="";if(y.length&&(b=`{ ...instance.exports, ${y.map(v=>`${JSON.stringify(v)}: ${l("promising")}(instance.exports[${JSON.stringify(v)}])`).join(", ")} }`),e.exports){let _=ft(e.exports,b,y);_?(c=_.source,b=_.name):b=`${l("convertExports")}(${b}, ${JSON.stringify(e.exports)}${y.length?`, ${JSON.stringify(y)}`:""})`}d.size&&p.unshift(`import { ${[...d].join(", ")} } from ${JSON.stringify(n)};`);let h=i?"instantiateStreaming":"instantiate",g=WebAssembly.Module.imports(new WebAssembly.Module(t)).map(_=>_.module),x={};g.includes("wasm:js-string")&&(x.builtins=["js-string"]),g.includes("'")&&(x.importedStringConstants="'");let k=Object.keys(x).length?`,${JSON.stringify(x)}`:"";return p.push(`export const {instance}=await WebAssembly.${h}(${a},{${u.join(",")}}${k});`),c&&p.push(c),p.push(`export const exports=${b};`),p.join(`
`)+`
`}function ft(e,t,n=[]){let r={Bool:o=>`!!${o}`,int:o=>`Number.isInteger(${o})`,big:o=>`typeof ${o}==="bigint"`,num:o=>`typeof ${o}==="number"`,Str:o=>`typeof ${o}==="string"`,"?Str":o=>`${o}==null||typeof ${o}==="string"`,ref:o=>`${o}!=null`,cl:o=>`typeof ${o}==="function"`,"?":o=>`${o}===undefined?null:${o}`},a={int:"an integer",big:"a BigInt",num:"a number",Str:"a string","?Str":"a string or null",ref:"a value",cl:"a function"},i=(o,f)=>o==="Bool"?`${f}!==0`:o==="U32"?`${f}>>>0`:o==="U64"?`BigInt.asUintN(64,${f})`:f,s=o=>typeof o=="string",d=!1,l=!1,p=[];for(let[o,f]of Object.entries(e)){let m=typeof f=="string"?f:f.r,y=typeof f=="string"?null:f.p??null;if(!(Array.isArray(m)?m.every(s):s(m))||y?.some(I=>I!==""&&!(I in r||I.startsWith("cl:"))))return null;let b=JSON.stringify(o),c=y?y.map((I,S)=>`a${S}`):null,h=[];y?.forEach((I,S)=>{let A=c[S];if(I!=="")if(I==="Bool"||I==="?")h.push(`${A}=${r[I](A)}`);else if(I.startsWith("cl:")){d=!0;let[,te,q]=I.split(":"),tn=[...te].map((z,E)=>`p${E}`),V=`f(${[...te].map((z,E)=>z==="B"?`!!p${E}`:z==="U"?`p${E}>>>0`:z==="W"?`BigInt.asUintN(64,p${E})`:`p${E}`).join(",")})`,rn=q==="b"?`${V}?1:0`:q==="S"?`$utuStr(${V})`:q==="n"?`${V}??null`:V;q==="S"&&(l=!0),h.push(`${A}=typeof ${A}==="function"?(f=>(${tn.join(",")})=>${rn})(${A}):$utuFail(${b},${S},"a function",${A})`)}else d=!0,h.push(`${r[I](A)}||$utuFail(${b},${S},${JSON.stringify(a[I])},${A})`),I==="?Str"&&h.push(`${A}??=null`)});let g=`$utuIn[${b}](${c?c.join(","):"...a"})`,x=I=>Array.isArray(m)?(I==="x"?"":"(v=>")+`${I==="x"?"x":"v"}.map((x,i)=>[${m.map(S=>`x=>${i(S,"x")}`).join(",")}][i](x))`+(I==="x"?"":`)(${I})`):i(m,I),k=n.includes(o)?x("x")==="x"?g:`${g}.then(x=>${x("x")})`:x(g),_=h.length?`(${[...h,k].join(",")})`:k,v=n.includes(o)&&h.length?`{try{return ${_}}catch(e){return Promise.reject(e)}}`:_;c?p.push(`${b}:(${c.join(",")})=>${v}`):p.push(`${b}:Object.defineProperty((...a)=>${v},"length",{value:$utuIn[${b}].length})`)}let u=[`const $utuIn=${t},$utuExports={...$utuIn,${p.join(",")}};`];return d&&u.unshift('const $utuFail=(name,i,what,v)=>{throw new TypeError(`${name}: argument ${i+1} must be ${what}, not ${v===null?"null":what==="an integer"&&typeof v==="number"?v:typeof v}`)};'),l&&u.unshift('const $utuStr=s=>typeof s==="string"?s:(()=>{throw new TypeError(`Wrong type from JavaScript: a Str, not ${s===null?"null":s instanceof Promise?"a Promise (await it: Promise[Str])":typeof s}`)})();'),{source:u.join(`
`),name:"$utuExports"}}function dt(e){return/^(async\s+)?(function\b|[\w$]+\s*=>|\([^()]*\)\s*=>)/.test(e)||/^\((f => \((p\d+(,p\d+)*)?\) => |v => \(\) => v\)\(|v => \(w => \(\) => w\)\()/.test(e)||e.startsWith("$utuFn(")}var ct={builtins:["js-string"],importedStringConstants:"'"};var De=()=>import("./browser-catalog.generated-TVPIZNWR.js");async function Ke(e,t,n){let r=e[`${t}_JSON`];if(r===void 0){let i=Uint8Array.from(atob(e[`${t}_GZIP`]),d=>d.charCodeAt(0)),s=new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"));r=await new Response(s).text()}let a=JSON.parse(r);if(a.version!==1)throw new Error(`Unsupported ${n} declaration ABI version`);return a}function N(e){let t;return()=>t??=e().catch(n=>{throw t=void 0,n})}var ee=N(async()=>Ke(await De(),"BROWSER_ABI","browser")),ut=N(async()=>Ke(await De(),"WORKER_ABI","worker"));function Ge(e,t,n){let r=a=>Object.fromEntries(Object.entries(a).filter(([i])=>n(i)));return{source:`mod ${e} {}`,abi:{...t,prefix:e,exports:r(t.exports),names:r(t.names),mutableGlobals:t.mutableGlobals.filter(n)}}}async function Ye(){return{source:"mod Browser {}",abi:await ee()}}var He=N(async()=>{let e=await ee(),t=new Set(e.ecmascript??[]);return Ge("JS",e,n=>t.has(n))}),mt=["AbortController","AbortSignal","Blob","ByteLengthQueuingStrategy","CompressionStream","CountQueuingStrategy","Crypto","CryptoKey","CustomEvent","DOMException","DecompressionStream","Event","EventTarget","File","FormData","Headers","MessageChannel","MessageEvent","MessagePort","ReadableByteStreamController","ReadableStream","ReadableStreamBYOBReader","ReadableStreamBYOBRequest","ReadableStreamDefaultController","ReadableStreamDefaultReader","Request","RequestInit","Response","ResponseInit","SubtleCrypto","TextDecoder","TextDecoderStream","TextEncoder","TextEncoderStream","TransformStream","TransformStreamDefaultController","URL","URLSearchParams","WebAssembly","WritableStream","WritableStreamDefaultController","WritableStreamDefaultWriter","atob","btoa","clearInterval","clearTimeout","console","crypto","fetch","navigator","performance","queueMicrotask","reportError","setInterval","setTimeout","structuredClone"],Ze=N(async()=>{let e=await ee(),t=new Set([...e.ecmascript??[],...mt]);return Ge("Web",e,n=>t.has(n))}),Xe=N(async()=>({source:"mod Worker {}",abi:await ut()}));var w="ir-wasm-",O=new Map([["std:Array",`// std/Array.utu \u2014 Array[T1]
//
// & maps to a WasmGC mutable array type with element type T1.
//
// Index sugar (lowered by lower-operators.js):
//   a[i]        \u2192  Array[T].get_index(a, i)     returns T1
//   a[s, e]     \u2192  Array[T].get_slice(a, s, e)  returns &
//   a[i] = v    \u2192  Array[T].set_index(a, i, v)  void

mod Array[T1] {
    // Declare & as a WasmGC mutable array type with element T1.
    // After instantiation with e.g. T1=I32 this becomes:
    //   (type $Array__I32 (array (mut I32)))
    type & = @ir/\\ <@@IR_WASM@@array type-repr="wasm-array:elem=T1:mut=true"/> \\/

    // \u2500\u2500 Index operator targets \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
    // These are called by the compiler when it lowers a[i], a[s,e], a[i]=v.

    // a[i] \u2014 read element at index i.
    fn &.get_index |self| (i: I32) T1 => @ir/\\ <ir-array-get><ir-ident name="self"/><ir-ident name="i"/></ir-array-get> \\/;

    // a[i] = v \u2014 write element at index i (returns void).
    fn &.set_index |self| (i: I32, v: T1) Void => @ir/\\ <ir-array-set><ir-ident name="self"/><ir-ident name="i"/><ir-ident name="v"/></ir-array-set> \\/;

    // a[s, e] \u2014 copy subrange [start, end) into a new array.
    fn &.get_slice |self| (start: I32, end_: I32) & => @ir/\\ <ir-array-slice><ir-ident name="self"/><ir-ident name="start"/><ir-ident name="end_"/></ir-array-slice> \\/;

    // \u2500\u2500 Named methods (explicit call syntax) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

    // Create an Array of n elements, initialized with fill.
    fn &.new(n: I32, fill: T1) & => @ir/\\ <ir-array-new><ir-ident name="n"/><ir-ident name="fill"/></ir-array-new> \\/;

    // Create an Array with Wasm's default value for T1 (zero or null).
    fn &.new_default(n: I32) & => @ir/\\ <ir-array-new><ir-ident name="n"/></ir-array-new> \\/;

    // Number of elements. Call as \`array.len()\`.
    fn &.len |self| () I32 => @ir/\\ <ir-array-len><ir-ident name="self"/></ir-array-len> \\/;
    fn &.is_empty |self| () Bool => self.len() == 0;
    fn &.first |self| () T1 => self[0];
    fn &.last |self| () T1 => self[self.len() - 1];

    // \`[1, 2, 3]\`: each element's str, between brackets (\`console.log(xs)\`).
    fn &.str |self| () Str {
        let out = "["
        for (self, 0 ..< self.len()) |x, i| {
            if i > 0 { out = out + ", " }
            out = out + x.str()
        }
        return out + "]"
    }

    // Aliases kept for explicit call sites.
    fn &.get |self| (i: I32) T1 => @ir/\\ <ir-array-get><ir-ident name="self"/><ir-ident name="i"/></ir-array-get> \\/;
    fn &.set |self| (i: I32, v: T1) Void => @ir/\\ <ir-array-set><ir-ident name="self"/><ir-ident name="i"/><ir-ident name="v"/></ir-array-set> \\/;
    fn &.slice |self| (start: I32, end_: I32) & => @ir/\\ <ir-array-slice><ir-ident name="self"/><ir-ident name="start"/><ir-ident name="end_"/></ir-array-slice> \\/;

    // self[at .. at+count) = source[start .. start+count), as one bulk copy.
    // Overlapping ranges of the same array copy correctly. Out of range traps.
    fn &.copy_from |self| (at: I32, source: &, start: I32, count: I32) Void => @ir/\\ <ir-array-copy>
            <ir-ident name="self"/>
            <ir-ident name="at"/>
            <ir-ident name="source"/>
            <ir-ident name="start"/>
            <ir-ident name="count"/>
        </ir-array-copy> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:Bool",`// std/Bool.utu \u2014 Bool scalar type module
// & is a WasmGC I32 used as boolean (0 = false, 1 = true).
// Logical operators live here like every other operator; the compiler lowers
// \`and\`, \`or\`, \`xor\`, and \`not\` through this module instead of hardcoding them.

mod Bool {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i32"/> \\/

    fn &:eq  |a, b| Bool => @ir/\\ <ir-i32-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i32-eq> \\/;
    fn &:ne  |a, b| Bool => @ir/\\ <ir-i32-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i32-ne> \\/;
    fn &:and |a, b| Bool => @ir/\\ <ir-i32-and><ir-ident name="a"/><ir-ident name="b"/></ir-i32-and> \\/;
    fn &:or  |a, b| Bool => @ir/\\ <ir-i32-or><ir-ident name="a"/><ir-ident name="b"/></ir-i32-or> \\/;
    fn &:xor |a, b| Bool => @ir/\\ <ir-i32-xor><ir-ident name="a"/><ir-ident name="b"/></ir-i32-xor> \\/;
    fn &:not |a| Bool => @ir/\\ <ir-i32-eqz><ir-ident name="a"/></ir-i32-eqz> \\/;

    // Decimal text, as JavaScript's String() spells it. Ships only when used.
    fn &.str |self| () Str {
        let format: fun(Bool) Str = @es/\\ (v) => (v ? "true" : "false") \\/
        return format(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Buffer",`// Geometrically growing native buffer, including non-defaultable element types.
// Its checks are kept only in a --safe build: otherwise an index past the
// length reaches the capacity beyond (and past that, the array's own bounds
// trap).
mod Buffer[T] {
    struct &:
        | values: Array[T]
        | length: I32

    fn &.new() & {
        return &{ values: [], length: 0 }
    }

    fn &.push |self| (value: T) Void {
        if self.length == self.values.len() {
            if checks() and self.length > 536870911 { fatal }
            let capacity = if self.length == 0 { 8 } else { self.length * 2 }
            let grown = Array[T].new(capacity, value)
            grown.copy_from(0, self.values, 0, self.length)
            self.values = grown
        }
        self.values[self.length] = value
        self.length += 1
    }

    fn &.len |self| () I32 { return self.length }

    fn &.is_empty |self| () Bool { return self.length == 0 }

    // b[i] and b[i] = v.
    fn &.get_index |self| (i: I32) T {
        if checks() and (i < 0 or i >= self.length) { fatal }
        return self.values[i]
    }

    fn &.set_index |self| (i: I32, value: T) Void {
        if checks() and (i < 0 or i >= self.length) { fatal }
        self.values[i] = value
    }

    // The last value, removed.
    fn &.pop |self| () T {
        if checks() and self.length == 0 { fatal }
        self.length -= 1
        return self.values[self.length]
    }

    fn &.clear |self| () Void { self.length = 0 }

    // Keeps the first \`length\` values.
    fn &.truncate |self| (length: I32) Void {
        if checks() and (length < 0 or length > self.length) { fatal }
        self.length = length
    }

    // Whether the build is --safe.
    fn checks() Bool => @ir/\\ <ir-safe-checks/> \\/;

    fn &.finish |self| () Array[T] {
        return self.values.slice(0, self.length)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Bytes",`//! Bytes between JavaScript and utu: \`using Bytes from std:Bytes;\`, then
//! \`Bytes.from_js(view)\`, a \`JS.Uint8Array\` (or a \`Browser.Uint8Array\`, or
//! Node's \`Buffer\`, which is one) copied into an \`Array[I32]\` of 0 to 255, and
//! \`Bytes.to_js(bytes)\`, the reverse: a new \`Uint8Array\`. Each copies four
//! bytes a host call. Nothing is shared: changing one side after a copy does
//! not change the other. Each function ships only when used.
//!
//! \`\`\`
//! let data = Bytes.from_js(Fs.readFileSync(path))
//! Fs.writeFileSync(out, Bytes.to_js(data))
//! let body = Bytes.from_js(new JS.Uint8Array(await response.arrayBuffer()))
//! \`\`\`
//!
//! For bytes read or written in place, without a copy, see a \`mem\`'s
//! \`copy_in\` and \`view\`.

using JS from std:JS

mod Bytes {
    /// The bytes of \`view\`, each 0 to 255.
    fn from_js(view: JS.Uint8Array) Array[I32] {
        let size: fun(JS.Uint8Array) I32 = @es/\\ (v) => v.length \\/
        let word: fun(JS.Uint8Array, I32) I32 = @es/\\ (v, i) => v[i] | v[i + 1] << 8 | v[i + 2] << 16 | v[i + 3] << 24 \\/
        let byte: fun(JS.Uint8Array, I32) I32 = @es/\\ (v, i) => v[i] \\/
        let n = size(view)
        let out = Array[I32].new(n, 0)
        let i = 0
        while (i + 4 <= n) {
            let w = word(view, i)
            out[i] = w & 255
            out[i + 1] = (w >> 8) & 255
            out[i + 2] = (w >> 16) & 255
            out[i + 3] = (w >> 24) & 255
            i += 4
        }
        while (i < n) {
            out[i] = byte(view, i)
            i += 1
        }
        return out
    }

    /// A new \`Uint8Array\` of \`bytes\`, each kept to its low eight bits.
    fn to_js(bytes: Array[I32]) JS.Uint8Array {
        let make: fun(I32) JS.Uint8Array = @es/\\ (n) => new Uint8Array(n) \\/
        let word: fun(JS.Uint8Array, I32, I32) Void = @es/\\ (v, i, w) => { v[i] = w; v[i + 1] = w >> 8; v[i + 2] = w >> 16; v[i + 3] = w >> 24 } \\/
        let byte: fun(JS.Uint8Array, I32, I32) Void = @es/\\ (v, i, b) => { v[i] = b } \\/
        let n = bytes.len()
        let view = make(n)
        let i = 0
        while (i + 4 <= n) {
            word(view, i, bytes[i] & 255 | (bytes[i + 1] & 255) << 8 | (bytes[i + 2] & 255) << 16 | bytes[i + 3] << 24)
            i += 4
        }
        while (i < n) {
            byte(view, i, bytes[i])
            i += 1
        }
        return view
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Externref",`// std/Externref.utu \u2014 Externref opaque external reference type module
// & maps to the WebAssembly Externref type: an opaque, garbage-collected
// reference to a host (JavaScript) object.
// Externrefs ARE nullable: ?Externref is valid.
//
// No arithmetic or comparison operators \u2014 externrefs are fully opaque.
// Host operations are accessed via @ir DSL or imported JS functions.

mod Externref {
    type & = @ir/\\ <@@IR_WASM@@ref type-repr="wasm-externref"/> \\/

    // The host value as text, as JavaScript's String() spells it (a caught
    // Error is its message with its name). Ships only when used.
    fn &.str |self| () Str {
        let format: fun(Externref) Str = @es/\\ (v) => String(v) \\/
        return format(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:F32",`// std/F32.utu \u2014 F32 scalar type module
// & is a WasmGC F32 value (stack-only, never heap-allocated, never nullable).

mod F32 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-f32"/> \\/

    fn &:add  |a, b| & => @ir/\\ <ir-f32-add><ir-ident name="a"/><ir-ident name="b"/></ir-f32-add> \\/;
    fn &:sub  |a, b| & => @ir/\\ <ir-f32-sub><ir-ident name="a"/><ir-ident name="b"/></ir-f32-sub> \\/;
    fn &:mul  |a, b| & => @ir/\\ <ir-f32-mul><ir-ident name="a"/><ir-ident name="b"/></ir-f32-mul> \\/;
    fn &:div  |a, b| & => @ir/\\ <ir-f32-div><ir-ident name="a"/><ir-ident name="b"/></ir-f32-div> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-f32-eq><ir-ident name="a"/><ir-ident name="b"/></ir-f32-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-f32-ne><ir-ident name="a"/><ir-ident name="b"/></ir-f32-ne> \\/;
    fn &:lt   |a, b| Bool => @ir/\\ <ir-f32-lt><ir-ident name="a"/><ir-ident name="b"/></ir-f32-lt> \\/;
    fn &:le   |a, b| Bool => @ir/\\ <ir-f32-le><ir-ident name="a"/><ir-ident name="b"/></ir-f32-le> \\/;
    fn &:gt   |a, b| Bool => @ir/\\ <ir-f32-gt><ir-ident name="a"/><ir-ident name="b"/></ir-f32-gt> \\/;
    fn &:ge   |a, b| Bool => @ir/\\ <ir-f32-ge><ir-ident name="a"/><ir-ident name="b"/></ir-f32-ge> \\/;
    fn &:neg  |a| & => @ir/\\ <ir-f32-neg><ir-ident name="a"/></ir-f32-neg> \\/;
    fn abs(x: &)  & => @ir/\\ <ir-f32-abs><ir-ident name="x"/></ir-f32-abs> \\/;
    fn sqrt(x: &) & => @ir/\\ <ir-f32-sqrt><ir-ident name="x"/></ir-f32-sqrt> \\/;
    fn ceil(x: &) & => @ir/\\ <ir-f32-ceil><ir-ident name="x"/></ir-f32-ceil> \\/;
    fn floor(x: &) & => @ir/\\ <ir-f32-floor><ir-ident name="x"/></ir-f32-floor> \\/;
    fn trunc(x: &) & => @ir/\\ <ir-f32-trunc><ir-ident name="x"/></ir-f32-trunc> \\/;
    fn nearest(x: &) & => @ir/\\ <ir-f32-nearest><ir-ident name="x"/></ir-f32-nearest> \\/;
    fn min(a: &, b: &) & => @ir/\\ <ir-f32-min><ir-ident name="a"/><ir-ident name="b"/></ir-f32-min> \\/;
    fn max(a: &, b: &) & => @ir/\\ <ir-f32-max><ir-ident name="a"/><ir-ident name="b"/></ir-f32-max> \\/;

    // Conversions are one wasm instruction each. Float \u2192 int saturates (NaN \u2192 0), like Rust \`as\`.
    // Itself: so \`x.f32()\` reads one way for every number type (a generic body).
    fn &.f32 |self| () & => @ir/\\ <ir-ident name="self"/> \\/;
    fn &.f64 |self| () F64 => @ir/\\ <ir-f64-promote><ir-ident name="self"/></ir-f64-promote> \\/;
    fn &.i32 |self| () I32 => @ir/\\ <ir-i32-trunc-s-sat-f32><ir-ident name="self"/></ir-i32-trunc-s-sat-f32> \\/;
    fn &.u32 |self| () U32 => @ir/\\ <ir-u32-trunc-u-sat-f32><ir-ident name="self"/></ir-u32-trunc-u-sat-f32> \\/;
    fn &.i64 |self| () I64 => @ir/\\ <ir-i64-trunc-s-sat-f32><ir-ident name="self"/></ir-i64-trunc-s-sat-f32> \\/;
    fn &.u64 |self| () U64 => @ir/\\ <ir-u64-trunc-u-sat-f32><ir-ident name="self"/></ir-u64-trunc-u-sat-f32> \\/;

    // The IEEE 754 bits, and back.
    fn &.bits |self| () I32 => @ir/\\ <ir-i32-reinterpret><ir-ident name="self"/></ir-i32-reinterpret> \\/;
    fn from_bits(bits: I32) & => @ir/\\ <ir-f32-reinterpret><ir-ident name="bits"/></ir-f32-reinterpret> \\/;

    // The shortest decimal that reads back as the same F32 (0.1, not
    // 0.10000000149011612). Ships only when used.
    fn &.str |self| () Str {
        let format: fun(F32) Str = @es/\\ (v) => { for (let p = 1; p < 10; p++) { const s = Number(v.toPrecision(p)); if (Math.fround(s) === v) return String(s); } return String(v); } \\/
        return format(self)
    }

    // Decimal text with \`digits\` after the point, as F64's fixed (of its value as an F64).
    fn &.fixed |self| (digits: I32) Str => self.f64().fixed(digits)
}
`.replaceAll("@@IR_WASM@@",w)],["std:F64",`// std/F64.utu \u2014 F64 scalar type module
// & is a WasmGC F64 value (stack-only, never heap-allocated, never nullable).

mod F64 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-f64"/> \\/

    fn &:add  |a, b| & => @ir/\\ <ir-f64-add><ir-ident name="a"/><ir-ident name="b"/></ir-f64-add> \\/;
    fn &:sub  |a, b| & => @ir/\\ <ir-f64-sub><ir-ident name="a"/><ir-ident name="b"/></ir-f64-sub> \\/;
    fn &:mul  |a, b| & => @ir/\\ <ir-f64-mul><ir-ident name="a"/><ir-ident name="b"/></ir-f64-mul> \\/;
    fn &:div  |a, b| & => @ir/\\ <ir-f64-div><ir-ident name="a"/><ir-ident name="b"/></ir-f64-div> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-f64-eq><ir-ident name="a"/><ir-ident name="b"/></ir-f64-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-f64-ne><ir-ident name="a"/><ir-ident name="b"/></ir-f64-ne> \\/;
    fn &:lt   |a, b| Bool => @ir/\\ <ir-f64-lt><ir-ident name="a"/><ir-ident name="b"/></ir-f64-lt> \\/;
    fn &:le   |a, b| Bool => @ir/\\ <ir-f64-le><ir-ident name="a"/><ir-ident name="b"/></ir-f64-le> \\/;
    fn &:gt   |a, b| Bool => @ir/\\ <ir-f64-gt><ir-ident name="a"/><ir-ident name="b"/></ir-f64-gt> \\/;
    fn &:ge   |a, b| Bool => @ir/\\ <ir-f64-ge><ir-ident name="a"/><ir-ident name="b"/></ir-f64-ge> \\/;
    fn &:neg  |a| & => @ir/\\ <ir-f64-neg><ir-ident name="a"/></ir-f64-neg> \\/;
    fn abs(x: &)  & => @ir/\\ <ir-f64-abs><ir-ident name="x"/></ir-f64-abs> \\/;
    fn sqrt(x: &) & => @ir/\\ <ir-f64-sqrt><ir-ident name="x"/></ir-f64-sqrt> \\/;
    fn ceil(x: &) & => @ir/\\ <ir-f64-ceil><ir-ident name="x"/></ir-f64-ceil> \\/;
    fn floor(x: &) & => @ir/\\ <ir-f64-floor><ir-ident name="x"/></ir-f64-floor> \\/;
    fn trunc(x: &) & => @ir/\\ <ir-f64-trunc><ir-ident name="x"/></ir-f64-trunc> \\/;
    fn nearest(x: &) & => @ir/\\ <ir-f64-nearest><ir-ident name="x"/></ir-f64-nearest> \\/;
    fn min(a: &, b: &) & => @ir/\\ <ir-f64-min><ir-ident name="a"/><ir-ident name="b"/></ir-f64-min> \\/;
    fn max(a: &, b: &) & => @ir/\\ <ir-f64-max><ir-ident name="a"/><ir-ident name="b"/></ir-f64-max> \\/;

    // Conversions are one wasm instruction each. Float \u2192 int saturates (NaN \u2192 0), like Rust \`as\`.
    // Itself: so \`x.f64()\` reads one way for every number type (a generic body).
    fn &.f64 |self| () & => @ir/\\ <ir-ident name="self"/> \\/;
    fn &.f32 |self| () F32 => @ir/\\ <ir-f32-demote><ir-ident name="self"/></ir-f32-demote> \\/;
    fn &.i32 |self| () I32 => @ir/\\ <ir-i32-trunc-s-sat-f64><ir-ident name="self"/></ir-i32-trunc-s-sat-f64> \\/;
    fn &.u32 |self| () U32 => @ir/\\ <ir-u32-trunc-u-sat-f64><ir-ident name="self"/></ir-u32-trunc-u-sat-f64> \\/;
    fn &.i64 |self| () I64 => @ir/\\ <ir-i64-trunc-s-sat-f64><ir-ident name="self"/></ir-i64-trunc-s-sat-f64> \\/;
    fn &.u64 |self| () U64 => @ir/\\ <ir-u64-trunc-u-sat-f64><ir-ident name="self"/></ir-u64-trunc-u-sat-f64> \\/;

    // The IEEE 754 bits, and back.
    fn &.bits |self| () I64 => @ir/\\ <ir-i64-reinterpret><ir-ident name="self"/></ir-i64-reinterpret> \\/;
    fn from_bits(bits: I64) & => @ir/\\ <ir-f64-reinterpret><ir-ident name="bits"/></ir-f64-reinterpret> \\/;

    // Decimal text, as JavaScript's String() spells it. Ships only when used.
    fn &.str |self| () Str {
        let format: fun(F64) Str = @es/\\ (v) => String(v) \\/
        return format(self)
    }

    // Decimal text with \`digits\` after the point (0 to 100), rounded, as
    // JavaScript's toFixed spells it: 2.5.fixed(2) is "2.50". Ships only when used.
    fn &.fixed |self| (digits: I32) Str {
        let format: fun(F64, I32) Str = @es/\\ (v, d) => v.toFixed(d) \\/
        return format(self, digits)
    }

    // \u2500\u2500 Math \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
    // Each ships only when used: the host's Math, one call each.

    /// The sine (of radians).
    fn &.sin |self| () & {
        let f: fun(&) & = @es/\\ Math.sin \\/
        return f(self)
    }

    /// The cosine.
    fn &.cos |self| () & {
        let f: fun(&) & = @es/\\ Math.cos \\/
        return f(self)
    }

    /// The tangent.
    fn &.tan |self| () & {
        let f: fun(&) & = @es/\\ Math.tan \\/
        return f(self)
    }

    /// The arcsine, in radians.
    fn &.asin |self| () & {
        let f: fun(&) & = @es/\\ Math.asin \\/
        return f(self)
    }

    /// The arccosine, in radians.
    fn &.acos |self| () & {
        let f: fun(&) & = @es/\\ Math.acos \\/
        return f(self)
    }

    /// The arctangent, in radians.
    fn &.atan |self| () & {
        let f: fun(&) & = @es/\\ Math.atan \\/
        return f(self)
    }

    /// $e^x$.
    fn &.exp |self| () & {
        let f: fun(&) & = @es/\\ Math.exp \\/
        return f(self)
    }

    /// The natural logarithm (NaN below 0).
    fn &.ln |self| () & {
        let f: fun(&) & = @es/\\ Math.log \\/
        return f(self)
    }

    /// The base-2 logarithm.
    fn &.log2 |self| () & {
        let f: fun(&) & = @es/\\ Math.log2 \\/
        return f(self)
    }

    /// The base-10 logarithm.
    fn &.log10 |self| () & {
        let f: fun(&) & = @es/\\ Math.log10 \\/
        return f(self)
    }

    /// The cube root.
    fn &.cbrt |self| () & {
        let f: fun(&) & = @es/\\ Math.cbrt \\/
        return f(self)
    }

    /// \`self\` to the power \`exponent\`.
    fn &.pow |self| (exponent: &) & {
        let f: fun(&, &) & = @es/\\ Math.pow \\/
        return f(self, exponent)
    }

    /// The angle of the point (\`other\`, \`self\`) from the x axis: \`y.atan2(x)\`, in radians.
    fn &.atan2 |self| (other: &) & {
        let f: fun(&, &) & = @es/\\ Math.atan2 \\/
        return f(self, other)
    }

    /// $sqrt(x^2 + y^2)$, without overflow on the way.
    fn &.hypot |self| (other: &) & {
        let f: fun(&, &) & = @es/\\ Math.hypot \\/
        return f(self, other)
    }

    /// Whether this is NaN, which is not equal even to itself.
    fn &.is_nan |self| () Bool { return self != self }

    /// Whether this is neither infinite nor NaN.
    fn &.is_finite |self| () Bool { return self - self == 0.0 }

    /// $pi$.
    fn pi() & { return 3.141592653589793 }

    /// Euler's number $e$.
    fn e() & { return 2.718281828459045 }

    /// Positive infinity.
    fn inf() & { return 1.0 / 0.0 }

    /// Not a number.
    fn nan() & { return 0.0 / 0.0 }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Gpu",`// Generated from src/runtime/gpu.js by the build. No runtime ships unless used.
mod gpu {
    fn init() Void {
        let install: fun() Void = @es/\\ () => { globalThis.__utuGpu ??= (function createGpuRuntime() {
  const MAP_READ = typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 0x0001;
  const U_MAP_READ = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.MAP_READ : 0x0001;
  const U_COPY_SRC = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.COPY_SRC : 0x0004;
  const U_COPY_DST = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.COPY_DST : 0x0008;
  const U_UNIFORM = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.UNIFORM : 0x0040;
  const U_STORAGE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.STORAGE : 0x0080;

  let cachedGpu = null;
  let cachedDevicePromise = null;
  let pipelineCache = new Map();

  async function getDevice() {
    const gpu = globalThis.navigator?.gpu;
    if (!gpu) throw new Error('WebGPU is not available (navigator.gpu is undefined)');
    if (gpu !== cachedGpu) {
      cachedGpu = gpu;
      cachedDevicePromise = null;
      pipelineCache = new Map();
    }
    if (!cachedDevicePromise) {
      cachedDevicePromise = (async () => {
        const adapter = await gpu.requestAdapter();
        if (!adapter) throw new Error('WebGPU adapter unavailable');
        return await adapter.requestDevice();
      })();
    }
    return await cachedDevicePromise;
  }

  function getPipeline(device, wgsl, entry) {
    const key = wgsl + '\\0' + entry;
    let p = pipelineCache.get(key);
    if (!p) {
      const module = device.createShaderModule({ code: wgsl });
      p = device.createComputePipeline({
        layout: 'auto',
        compute: { module, entryPoint: entry },
      });
      pipelineCache.set(key, p);
    }
    return p;
  }

  return {
    begin() {
      return {
        buffers: [],
        dispatches: [],
        pendingBinds: [],
        readbackBytes: new Map(),
      };
    },
    upload(session, view, readback) {
      const id = session.buffers.length;
      const copy = new Uint32Array(view.length);
      copy.set(view);
      session.buffers.push({
        kind: 'upload',
        data: copy,
        byteLength: copy.byteLength,
        readback: !!readback,
      });
      return id;
    },
    allocOut(session, byteLength) {
      const id = session.buffers.length;
      session.buffers.push({
        kind: 'out',
        data: null,
        byteLength: byteLength | 0,
        readback: true,
      });
      return id;
    },
    allocScratch(session, byteLength) {
      const id = session.buffers.length;
      session.buffers.push({
        kind: 'scratch',
        data: null,
        byteLength: byteLength | 0,
        readback: false,
      });
      return id;
    },
    bind(session, bufId) {
      session.pendingBinds.push(bufId | 0);
    },
    dispatch(session, wgsl, entry, wgX, wgY, wgZ, gx, gy, gz, uniView) {
      const binds = session.pendingBinds;
      session.pendingBinds = [];
      const uniform = new Uint32Array(uniView.length);
      uniform.set(uniView);
      session.dispatches.push({
        wgsl,
        entry,
        wgX: wgX | 0,
        wgY: wgY | 0,
        wgZ: wgZ | 0,
        gx: gx >>> 0,
        gy: gy >>> 0,
        gz: gz >>> 0,
        binds,
        uniform,
      });
    },
    copyReadback(session, bufId, view) {
      const bytes = session.readbackBytes.get(bufId | 0);
      if (!bytes) return;
      const dst = new Uint8Array(view.buffer, view.byteOffset, Math.min(view.byteLength, bytes.byteLength));
      dst.set(bytes.subarray(0, dst.byteLength));
    },
    async submit(session, onReadback) {
      const device = await getDevice();
      const gpuBuffers = [];
      const toDestroy = [];
      try {
        for (let i = 0; i < session.buffers.length; i++) {
          const b = session.buffers[i];
          const size = Math.max(4, (b.byteLength + 3) & ~3);
          let usage = U_STORAGE;
          if (b.kind === 'upload') {
            usage |= U_COPY_DST;
            if (b.readback) usage |= U_COPY_SRC;
          } else if (b.kind === 'out') {
            usage |= U_COPY_SRC;
          }
          const gpuBuf = device.createBuffer({ size, usage });
          gpuBuffers.push(gpuBuf);
          toDestroy.push(gpuBuf);
          if (b.kind === 'upload' && b.byteLength > 0) {
            device.queue.writeBuffer(gpuBuf, 0, b.data.buffer, b.data.byteOffset, b.data.byteLength);
          }
        }

        const encoder = device.createCommandEncoder();
        for (let i = 0; i < session.dispatches.length; i++) {
          const d = session.dispatches[i];
          const pipeline = getPipeline(device, d.wgsl, d.entry);
          const uniSize = Math.max(16, (d.uniform.byteLength + 15) & ~15);
          const uniBuf = device.createBuffer({ size: uniSize, usage: U_UNIFORM | U_COPY_DST });
          toDestroy.push(uniBuf);
          device.queue.writeBuffer(uniBuf, 0, d.uniform.buffer, d.uniform.byteOffset, d.uniform.byteLength);

          const entries = [];
          for (let k = 0; k < d.binds.length; k++) {
            entries.push({ binding: k, resource: { buffer: gpuBuffers[d.binds[k]] } });
          }
          entries.push({ binding: d.binds.length, resource: { buffer: uniBuf } });
          const bindGroup = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries,
          });
          const pass = encoder.beginComputePass();
          pass.setPipeline(pipeline);
          pass.setBindGroup(0, bindGroup);
          if (d.gx > 0 && d.gy > 0 && d.gz > 0) {
            pass.dispatchWorkgroups(
              Math.ceil(d.gx / d.wgX),
              Math.ceil(d.gy / d.wgY),
              Math.ceil(d.gz / d.wgZ),
            );
          }
          pass.end();
        }

        const stagings = [];
        for (let i = 0; i < session.buffers.length; i++) {
          const b = session.buffers[i];
          if (b.readback && b.byteLength > 0) {
            const size = (b.byteLength + 3) & ~3;
            const staging = device.createBuffer({ size, usage: U_MAP_READ | U_COPY_DST });
            encoder.copyBufferToBuffer(gpuBuffers[i], 0, staging, 0, size);
            stagings.push({ id: i, staging, byteLength: b.byteLength });
            toDestroy.push(staging);
          }
        }

        device.queue.submit([encoder.finish()]);

        if (stagings.length > 0) {
          await Promise.all(stagings.map(s => s.staging.mapAsync(MAP_READ)));
          for (const s of stagings) {
            const mapped = new Uint8Array(s.staging.getMappedRange(), 0, s.byteLength);
            const copy = new Uint8Array(s.byteLength);
            copy.set(mapped);
            session.readbackBytes.set(s.id, copy);
            s.staging.unmap();
          }
        }

        if (onReadback) onReadback();
      } finally {
        for (const buf of toDestroy) {
          try { buf.destroy?.(); } catch {}
        }
      }
    },
  };
})(); } \\/;
        install();
    }
    fn begin() Externref {
        init();
        let f: fun() Externref = @es/\\ () => globalThis.__utuGpu.begin() \\/;
        return f();
    }
    fn upload(session: Externref, view: Externref, readback: Bool) I32 {
        let f: fun(Externref, Externref, Bool) I32 = @es/\\ (s, v, rb) => globalThis.__utuGpu.upload(s, v, rb) \\/;
        return f(session, view, readback);
    }
    fn alloc_out(session: Externref, byte_len: I32) I32 {
        let f: fun(Externref, I32) I32 = @es/\\ (s, n) => globalThis.__utuGpu.allocOut(s, n) \\/;
        return f(session, byte_len);
    }
    fn alloc_scratch(session: Externref, byte_len: I32) I32 {
        let f: fun(Externref, I32) I32 = @es/\\ (s, n) => globalThis.__utuGpu.allocScratch(s, n) \\/;
        return f(session, byte_len);
    }
    fn bind(session: Externref, buf_id: I32) Void {
        let f: fun(Externref, I32) Void = @es/\\ (s, id) => { globalThis.__utuGpu.bind(s, id); } \\/;
        f(session, buf_id);
    }
    fn dispatch(session: Externref, wgsl: Str, entry: Str, wg_x: I32, wg_y: I32, wg_z: I32, gx: U32, gy: U32, gz: U32, uni_view: Externref) Void {
        let f: fun(Externref, Str, Str, I32, I32, I32, U32, U32, U32, Externref) Void = @es/\\ (s, wgsl, entry, wx, wy, wz, gx, gy, gz, u) => { globalThis.__utuGpu.dispatch(s, wgsl, entry, wx, wy, wz, gx, gy, gz, u); } \\/;
        f(session, wgsl, entry, wg_x, wg_y, wg_z, gx, gy, gz, uni_view);
    }
    fn copy_readback(session: Externref, buf_id: I32, view: Externref) Void {
        let f: fun(Externref, I32, Externref) Void = @es/\\ (s, id, v) => { globalThis.__utuGpu.copyReadback(s, id, v); } \\/;
        f(session, buf_id, view);
    }
    fn submit(session: Externref, on_readback: cl() Void) Promise[Void] {
        let f: fun(Externref, cl() Void) Promise[Void] = @es/\\ (s, cb) => globalThis.__utuGpu.submit(s, cb) \\/;
        return f(session, on_readback);
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Group",`mod Group[K, T] {
    struct &:
        | key: K
        | values: Array[T]
    fn &.new(key: K) & {
        return &{ key: key, values: [] }
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:I31",`// std/I31.utu \u2014 I31 WasmGC reference type module
// & maps to WasmGC i31ref: a 31-bit signed integer packed into a GC reference.
// I31 IS nullable: ?I31 is valid (it is a heap reference).
//
// I31 is useful when you need a type that fits in both a GC reference slot
// and carries an integer payload without heap allocation.
// The sign bit of the 32-bit I32 is used to tag the reference, so only
// 31 bits of payload are available.

mod I31 {
    type & = @ir/\\ <@@IR_WASM@@ref type-repr="wasm-i31"/> \\/

    // Pack an I32 value into an I31 reference (truncates to 31 bits).
    fn from_i32(x: I32) & => @ir/\\ <ir-i31-new><ir-ident name="x"/></ir-i31-new> \\/;

    // Unpack as signed I32 (sign-extends from 31 bits).
    fn get_s(r: &) I32 => @ir/\\ <ir-i31-get-s><ir-ident name="r"/></ir-i31-get-s> \\/;

    // Unpack as unsigned I32 (zero-extends from 31 bits).
    fn get_u(r: &) I32 => @ir/\\ <ir-i31-get-u><ir-ident name="r"/></ir-i31-get-u> \\/;

    // Reference equality (same I31 value \u2192 same reference \u2192 eq).
    fn &:eq |a, b| Bool => @ir/\\ <ir-ref-eq><ir-ident name="a"/><ir-ident name="b"/></ir-ref-eq> \\/;
    fn &:ne |a, b| Bool => @ir/\\ <ir-ref-ne><ir-ident name="a"/><ir-ident name="b"/></ir-ref-ne> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:I32",`// std/I32.utu \u2014 I32 scalar type module
// & is a WasmGC I32 value (stack-only, never heap-allocated, never nullable).

mod I32 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i32"/> \\/

    fn &:add  |a, b| & => @ir/\\ <ir-i32-add><ir-ident name="a"/><ir-ident name="b"/></ir-i32-add> \\/;
    fn &:sub  |a, b| & => @ir/\\ <ir-i32-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i32-sub> \\/;
    fn &:mul  |a, b| & => @ir/\\ <ir-i32-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i32-mul> \\/;
    fn &:div  |a, b| & => @ir/\\ <ir-i32-div-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-div-s> \\/;
    fn &:rem  |a, b| & => @ir/\\ <ir-i32-rem-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-rem-s> \\/;
    fn &:band |a, b| & => @ir/\\ <ir-i32-and><ir-ident name="a"/><ir-ident name="b"/></ir-i32-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-i32-or><ir-ident name="a"/><ir-ident name="b"/></ir-i32-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-i32-xor><ir-ident name="a"/><ir-ident name="b"/></ir-i32-xor> \\/;
    fn &:shl  |a, b| & => @ir/\\ <ir-i32-shl><ir-ident name="a"/><ir-ident name="b"/></ir-i32-shl> \\/;
    fn &:shr  |a, b| & => @ir/\\ <ir-i32-shr-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-shr-s> \\/;
    fn &:ushr |a, b| & => @ir/\\ <ir-i32-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32-shr-u> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-i32-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i32-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-i32-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i32-ne> \\/;
    fn &:lt   |a, b| Bool => @ir/\\ <ir-i32-lt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-lt-s> \\/;
    fn &:le   |a, b| Bool => @ir/\\ <ir-i32-le-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-le-s> \\/;
    fn &:gt   |a, b| Bool => @ir/\\ <ir-i32-gt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-gt-s> \\/;
    fn &:ge   |a, b| Bool => @ir/\\ <ir-i32-ge-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32-ge-s> \\/;
    // wasm has no I32.neg / I32.not; express them with real ops.
    //   neg a  = 0 - a
    //   bnot a = a xor 0xFFFFFFFF (-1)
    // The lesser and the greater of two; the size of one (the least I32's is itself: 0 - x wraps).
    fn min(p: &, q: &) & { return if p < q { p } else { q } }
    fn max(p: &, q: &) & { return if q < p { p } else { q } }
    fn abs(v: &) & { return if v < 0 { -v } else { v } }
    fn &:neg  |a| & => @ir/\\ <ir-i32-sub><ir-lit kind="int" type-name="I32" value="0"/><ir-ident name="a"/></ir-i32-sub> \\/;
    fn &:bnot |a| & => @ir/\\ <ir-i32-xor><ir-ident name="a"/><ir-lit kind="int" type-name="I32" value="-1"/></ir-i32-xor> \\/;
    fn clz(x: &) & => @ir/\\ <ir-i32-clz><ir-ident name="x"/></ir-i32-clz> \\/;
    fn ctz(x: &) & => @ir/\\ <ir-i32-ctz><ir-ident name="x"/></ir-i32-ctz> \\/;
    fn popcnt(x: &) & => @ir/\\ <ir-i32-popcnt><ir-ident name="x"/></ir-i32-popcnt> \\/;

    // Conversions are one wasm instruction each. Float \u2192 int saturates (NaN \u2192 0), like Rust \`as\`.
    // Itself: so \`x.i32()\` reads one way for every number type (a generic body).
    fn &.i32 |self| () & => @ir/\\ <ir-ident name="self"/> \\/;
    fn &.i64 |self| () I64 => @ir/\\ <ir-i64-extend-s><ir-ident name="self"/></ir-i64-extend-s> \\/;
    fn &.u64 |self| () U64 => @ir/\\ <ir-u64-extend-s><ir-ident name="self"/></ir-u64-extend-s> \\/;
    fn &.u32 |self| () U32 => @ir/\\ <ir-u32-or><ir-ident name="self"/><ir-lit kind="int" type-name="U32" value="0"/></ir-u32-or> \\/;
    fn &.f32 |self| () F32 => @ir/\\ <ir-f32-convert-s-i32><ir-ident name="self"/></ir-f32-convert-s-i32> \\/;
    fn &.f64 |self| () F64 => @ir/\\ <ir-f64-convert-s-i32><ir-ident name="self"/></ir-f64-convert-s-i32> \\/;

    // Decimal text, as JavaScript's String() spells it. Ships only when used.
    fn &.str |self| () Str {
        let format: fun(I32) Str = @es/\\ (v) => String(v) \\/
        return format(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:I64",`// std/I64.utu \u2014 I64 scalar type module
mod I64 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i64"/> \\/

    fn &:add  |a, b| & => @ir/\\ <ir-i64-add><ir-ident name="a"/><ir-ident name="b"/></ir-i64-add> \\/;
    fn &:sub  |a, b| & => @ir/\\ <ir-i64-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i64-sub> \\/;
    fn &:mul  |a, b| & => @ir/\\ <ir-i64-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i64-mul> \\/;
    fn &:div  |a, b| & => @ir/\\ <ir-i64-div-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-div-s> \\/;
    fn &:rem  |a, b| & => @ir/\\ <ir-i64-rem-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-rem-s> \\/;
    fn &:band |a, b| & => @ir/\\ <ir-i64-and><ir-ident name="a"/><ir-ident name="b"/></ir-i64-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-i64-or><ir-ident name="a"/><ir-ident name="b"/></ir-i64-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-i64-xor><ir-ident name="a"/><ir-ident name="b"/></ir-i64-xor> \\/;
    fn &:shl  |a, b| & => @ir/\\ <ir-i64-shl><ir-ident name="a"/><ir-ident name="b"/></ir-i64-shl> \\/;
    fn &:shr  |a, b| & => @ir/\\ <ir-i64-shr-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-shr-s> \\/;
    fn &:ushr |a, b| & => @ir/\\ <ir-i64-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-i64-shr-u> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-i64-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i64-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-i64-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i64-ne> \\/;
    fn &:lt   |a, b| Bool => @ir/\\ <ir-i64-lt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-lt-s> \\/;
    fn &:le   |a, b| Bool => @ir/\\ <ir-i64-le-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-le-s> \\/;
    fn &:gt   |a, b| Bool => @ir/\\ <ir-i64-gt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-gt-s> \\/;
    fn &:ge   |a, b| Bool => @ir/\\ <ir-i64-ge-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64-ge-s> \\/;
    // wasm has no I64.neg / I64.not; express them with real ops.
    //   neg a  = 0 - a
    //   bnot a = a xor 0xFFFFFFFFFFFFFFFF (-1)
    // The lesser and the greater of two; the size of one (the least I64's is itself: 0 - x wraps).
    fn min(p: &, q: &) & { return if p < q { p } else { q } }
    fn max(p: &, q: &) & { return if q < p { p } else { q } }
    fn abs(v: &) & { return if v < 0 { -v } else { v } }
    fn &:neg  |a| & => @ir/\\ <ir-i64-sub><ir-lit kind="int" type-name="I64" value="0"/><ir-ident name="a"/></ir-i64-sub> \\/;
    fn &:bnot |a| & => @ir/\\ <ir-i64-xor><ir-ident name="a"/><ir-lit kind="int" type-name="I64" value="-1"/></ir-i64-xor> \\/;
    // Leading zeros, trailing zeros, and one bits: each as a I64.
    fn clz(x: &) & => @ir/\\ <ir-i64-clz><ir-ident name="x"/></ir-i64-clz> \\/;
    fn ctz(x: &) & => @ir/\\ <ir-i64-ctz><ir-ident name="x"/></ir-i64-ctz> \\/;
    fn popcnt(x: &) & => @ir/\\ <ir-i64-popcnt><ir-ident name="x"/></ir-i64-popcnt> \\/;

    // Conversions are one wasm instruction each. Float \u2192 int saturates (NaN \u2192 0), like Rust \`as\`.
    // Itself: so \`x.i64()\` reads one way for every number type (a generic body).
    fn &.i64 |self| () & => @ir/\\ <ir-ident name="self"/> \\/;
    fn &.i32 |self| () I32 => @ir/\\ <ir-i32-wrap><ir-ident name="self"/></ir-i32-wrap> \\/;
    fn &.u32 |self| () U32 => @ir/\\ <ir-u32-wrap><ir-ident name="self"/></ir-u32-wrap> \\/;
    fn &.u64 |self| () U64 => @ir/\\ <ir-u64-or><ir-ident name="self"/><ir-lit kind="int" type-name="U64" value="0"/></ir-u64-or> \\/;
    fn &.f32 |self| () F32 => @ir/\\ <ir-f32-convert-s-i64><ir-ident name="self"/></ir-f32-convert-s-i64> \\/;
    fn &.f64 |self| () F64 => @ir/\\ <ir-f64-convert-s-i64><ir-ident name="self"/></ir-f64-convert-s-i64> \\/;

    // Decimal text, as JavaScript's String() spells it. Ships only when used.
    fn &.str |self| () Str {
        let format: fun(I64) Str = @es/\\ (v) => String(v) \\/
        return format(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:IntMap",`//! I32 keys to values of any type: \`using IntMap from std:IntMap\`.
//!
//! \`\`\`
//! let m = IntMap[Str].new()
//! m.set(7, "seven")
//! m.get(7, "?")      // seven
//! m.get(8, "?")      // ?: absent
//! m.remove(7)        // true
//! \`\`\`
//!
//! Linear probing over a power-of-two table, at most half full. Keys are mixed
//! with a Fibonacci multiply, so sequential and strided keys spread out.

mod IntMap[V] {
    struct &:
        | slots: Array[I32]
        | values: Array[V]
        | full: Array[I32]
        | count: I32
        | shift: I32

    /// An empty map.
    fn &.new() & {
        return &{ slots: Array[I32].new(0, 0), values: [], full: Array[I32].new(0, 0), count: 0, shift: 29 }
    }

    /// How many keys it has.
    fn &.len |self| () I32 { return self.count }

    // The slot key's run begins at.
    fn &.home |self| (key: I32) I32 { return (key * -1640531535) >>> self.shift }

    // The slot holding key, or the empty slot where it belongs.
    fn &.slot |self| (key: I32) I32 {
        let mask = self.slots.len() - 1
        let i = self.home(key)
        while (self.full[i] != 0 and self.slots[i] != key) { i = (i + 1) & mask }
        return i
    }

    /// Whether it has \`key\`.
    fn &.has |self| (key: I32) Bool {
        if self.count == 0 { return false }
        return self.full[self.slot(key)] != 0
    }

    /// The value of \`key\`, or \`missing\` when it has none.
    fn &.get |self| (key: I32, missing: V) V {
        if self.count == 0 { return missing }
        let i = self.slot(key)
        return if self.full[i] != 0 { self.values[i] } else { missing }
    }

    /// \`key\`'s value is now \`value\`.
    fn &.set |self| (key: I32, value: V) Void {
        let i = if self.slots.len() > 0 { self.slot(key) } else { -1 }
        if i < 0 or self.full[i] == 0 {
            if (self.count + 1) * 2 > self.slots.len() {
                self.grow(value)
                i = self.slot(key)
            }
            self.full[i] = 1
            self.slots[i] = key
            self.count += 1
        }
        self.values[i] = value
    }

    /// Removes \`key\`; whether it had one. (Its value stays referenced until
    /// another key takes its slot.)
    fn &.remove |self| (key: I32) Bool {
        if self.count == 0 { return false }
        let mask = self.slots.len() - 1
        let i = self.slot(key)
        if self.full[i] == 0 { return false }
        // Backward-shift deletion: later keys of the run move up, so no tombstones.
        let j = i
        while (true) {
            j = (j + 1) & mask
            if self.full[j] == 0 { break }
            let home = self.home(self.slots[j])
            // Move j's key to the hole at i unless its home lies in (i, j].
            let stays = if i <= j { home > i and home <= j } else { home > i or home <= j }
            if not stays {
                self.slots[i] = self.slots[j]
                self.values[i] = self.values[j]
                i = j
            }
        }
        self.full[i] = 0
        self.count -= 1
        return true
    }

    /// Its keys, in no particular order.
    fn &.keys |self| () Array[I32] {
        let out = Array[I32].new(self.count, 0)
        let k = 0
        for (0 ..< self.slots.len()) |i| {
            if self.full[i] != 0 {
                out[k] = self.slots[i]
                k += 1
            }
        }
        return out
    }

    // Twice the room (16 at first); \`fill\` fills the new values.
    fn &.grow |self| (fill: V) Void {
        let slots = self.slots
        let values = self.values
        let full = self.full
        let size = if slots.len() == 0 { 16 } else { slots.len() * 2 }
        self.slots = Array[I32].new(size, 0)
        self.values = Array[V].new(size, fill)
        self.full = Array[I32].new(size, 0)
        self.shift -= 1
        for (0 ..< slots.len()) |j| {
            if full[j] != 0 {
                let i = self.slot(slots[j])
                self.full[i] = 1
                self.slots[i] = slots[j]
                self.values[i] = values[j]
            }
        }
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Interner",`// std/Interner.utu \u2014 byte strings to dense I32 ids: 0, 1, 2, \u2026 in first-seen order.
//
//   let names = Interner.new();
//   let id = names.str("caf\xE9");   // a string: its UTF-8 bytes
//   names.begin();
//   for (start ..< end) |i| { names.byte(src[i]); };   // bytes: from a mem, an array
//   let id = names.finish();      // the same bytes always get the same id
//   names.size(id); names.byte_at(id, 0); names.ascii(id);
//
// A key is bytes, 0 to 255. \`byte\` traps on anything else in safe builds
// (unsafe builds keep the low 8 bits), so feed it bytes, not a string's
// UTF-16 code units: \`str\` encodes a string as UTF-8, the same bytes a hosted
// mem's \`copy_in\` writes, so a string and its bytes from a mem get one id.
// The bytes of a new key are kept; a repeated key's are dropped.
// FNV-1a hashing, linear probing over a power-of-two table at most half full.
mod Interner {
    struct &:
        | bytes: Array[I32]
        | used: I32
        | starts: Array[I32]
        | hashes: Array[I32]
        | count: I32
        | table: Array[I32]
        | start: I32
        | hash: I32

    fn &.new() & {
        return &{ bytes: Array[I32].new(256, 0), used: 0, starts: Array[I32].new(64, 0), hashes: Array[I32].new(64, 0),
           count: 0, table: Array[I32].new(64, 0), start: 0, hash: 0 }
    }

    // Distinct keys so far.
    fn &.len |self| () I32 {
        return self.count
    }

    fn &.begin |self| () Void {
        self.start = self.used
        self.hash = -2128831035
    }

    // One byte of the key, 0 to 255.
    fn &.byte |self| (b: I32) Void {
        if checks() and (b < 0 or b > 255) { fatal }
        if self.used == self.bytes.len() {
            let grown = Array[I32].new(self.used * 2, 0)
            grown.copy_from(0, self.bytes, 0, self.used)
            self.bytes = grown
        }
        self.bytes[self.used] = b & 255
        self.used += 1
        self.hash = (self.hash ^ (b & 255)) * 16777619
    }

    // The id of \`s\` as UTF-8, adding it if it is new: begin, its bytes, finish.
    // A lone surrogate is 3 bytes of its own (WTF-8), so distinct strings
    // always get distinct ids.
    fn &.str |self| (s: Str) I32 {
        self.begin()
        let n = s.len()
        let i = 0
        while (i < n) {
            let c = s[i]
            i += 1
            if c >= 55296 and c <= 56319 and i < n and s[i] >= 56320 and s[i] <= 57343 {
                c = 65536 + ((c - 55296) << 10) + (s[i] - 56320)
                i += 1
            }
            if c < 128 {
                self.byte(c)
            } else if c < 2048 {
                self.byte(192 | (c >> 6))
                self.byte(128 | (c & 63))
            } else if c < 65536 {
                self.byte(224 | (c >> 12))
                self.byte(128 | ((c >> 6) & 63))
                self.byte(128 | (c & 63))
            } else {
                self.byte(240 | (c >> 18))
                self.byte(128 | ((c >> 12) & 63))
                self.byte(128 | ((c >> 6) & 63))
                self.byte(128 | (c & 63))
            }
        }
        return self.finish()
    }

    // The id of the bytes since begin(), adding them if they are new.
    fn &.finish |self| () I32 {
        let mask = self.table.len() - 1
        let i = self.hash & mask
        let length = self.used - self.start
        while (self.table[i] != 0) {
            let id = self.table[i] - 1
            if self.hashes[id] == self.hash and self.same(id, length) {
                self.used = self.start
                return id
            }
            i = (i + 1) & mask
        }
        let id = self.count
        if id + 1 == self.starts.len() {
            let starts = Array[I32].new(self.starts.len() * 2, 0)
            starts.copy_from(0, self.starts, 0, self.starts.len())
            self.starts = starts
            let hashes = Array[I32].new(self.hashes.len() * 2, 0)
            hashes.copy_from(0, self.hashes, 0, self.hashes.len())
            self.hashes = hashes
        }
        self.starts[id] = self.start
        self.starts[id + 1] = self.used
        self.hashes[id] = self.hash
        self.count += 1
        self.table[i] = id + 1
        if self.count * 2 > self.table.len() { self.rehash() }
        return id
    }

    fn &.same |self| (id: I32, length: I32) Bool {
        let at = self.starts[id]
        if self.starts[id + 1] - at != length { return false }
        for (0 ..< length) |k| {
            if self.bytes[at + k] != self.bytes[self.start + k] { return false }
        }
        return true
    }

    fn &.rehash |self| () Void {
        let table = Array[I32].new(self.table.len() * 2, 0)
        let mask = table.len() - 1
        for (0 ..< self.count) |id| {
            let i = self.hashes[id] & mask
            while (table[i] != 0) { i = (i + 1) & mask }
            table[i] = id + 1
        }
        self.table = table
    }

    // Byte length of a key.
    fn &.size |self| (id: I32) I32 {
        return self.starts[id + 1] - self.starts[id]
    }

    fn &.byte_at |self| (id: I32, k: I32) I32 {
        if checks() and (k < 0 or k >= self.size(id)) { fatal }
        return self.bytes[self.starts[id] + k]
    }

    fn checks() Bool => @ir/\\ <ir-safe-checks/> \\/;

    // The key as a string, one character per byte: exact for ASCII; a
    // multi-byte UTF-8 character shows as its bytes.
    fn &.ascii |self| (id: I32) Str {
        return Str.from_codes(self.bytes.slice(self.starts[id], self.starts[id + 1]), self.size(id))
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:JsonRuntime",`struct JsonReader__:
    | text: Str
    | at: I32
    | n: I32
    | failed: I32
    | reason: Str
    | ks: I32
    | kl: I32
    | key: Str
    | depth: I32
    | names: Array[I32]
    | where: Str
    | matched: I32

struct JsonWriter__:
    | buf: Array[I32]
    | n: I32
    | names: Array[I32]

let __json_number: fun(Str) F64 = @es/\\ s => +s \\/
let __json_float_text: fun(F64) Str = @es/\\ x => Number.isFinite(x) ? String(x) : 'null' \\/

fn __json_codes(s: Str) Array[I32] {
    let codes = Array[I32].new_default(s.len())
    for (0..<s.len()) |i| {
        codes[i] = s[i]
    }
    return codes
}

fn __json_reader(text: Str) JsonReader__ {
    return JsonReader__ { text: text, at: 0, n: text.len(), failed: 0, reason: "", ks: 0, kl: 0, key: "", depth: 0, names: __json_codes(__json_names()), where: "", matched: 0 }
}

// Start over from the beginning, for the next match arm.
fn __json_restart(r: JsonReader__) Void {
    r.at = 0
    r.failed = 0
    r.reason = ""
    r.depth = 0
    r.where = ""
    r.matched = 0
}

// After one part of a match pattern: count it, or name where it failed.
fn __json_at(r: JsonReader__, was_ok: Bool, where: Str) Void {
    if was_ok {
        if r.failed != 0 {
            r.where = where
        } else {
            r.matched += 1
        }
    }
}

// Record the first problem; then every later read stops at the end of input.
fn __json_fail(r: JsonReader__, why: Str) Void {
    if r.failed == 0 {
        r.failed = r.at + 1
        r.reason = why
    }
    r.at = r.n
}

fn __json_ws(r: JsonReader__) Void {
    let t = r.text
    let n = r.n
    let i = r.at
    while (i < n) {
        let c = t[i]
        if c == 32 or c == 10 or c == 13 or c == 9 {
            i += 1
        } else {
            break
        }
    }
    r.at = i
}

fn __json_peek(r: JsonReader__) I32 {
    __json_ws(r)
    return if r.at < r.n { r.text[r.at] } else { -1 }
}

fn __json_open(r: JsonReader__, c: I32, why: Str) Void {
    if __json_peek(r) == c {
        r.at += 1
        if c != 58 {
            __json_enter(r)
        }
    } else {
        __json_fail(r, why)
    }
}

// Into an object or array: one level deeper (out again at its close).
fn __json_enter(r: JsonReader__) Void {
    r.depth += 1
    if r.depth > 512 {
        __json_fail(r, "nested too deeply")
    }
}

fn __json_colon(r: JsonReader__) Void {
    __json_open(r, 58, "expected ':'")
}

// After an opening bracket: whether the container has a first element.
fn __json_first(r: JsonReader__, close: I32) Bool {
    return if __json_peek(r) == close {
        r.at += 1
        r.depth -= 1
        false
    } else {
        r.failed == 0
    }
}

// After an element: whether another one follows.
fn __json_next(r: JsonReader__, close: I32) Bool {
    let c = __json_peek(r)
    return if c == 44 {
        r.at += 1
        true
    } else {
        if c == close {
            r.at += 1
            r.depth -= 1
        } else {
            __json_fail(r, if close == 125 { "expected ',' or '}'" } else { "expected ',' or ']'" })
        }
        false
    }
}

fn __json_end(r: JsonReader__) Void {
    if __json_peek(r) != -1 {
        __json_fail(r, "unexpected text after the value")
    }
}

fn __json_missing(r: JsonReader__, name: Str) Void {
    __json_fail(r, "missing field \\"" + name + "\\"")
}

fn __json_word(r: JsonReader__, word: Str) Bool {
    let n = word.len()
    let ok = r.at + n <= r.n
    let i = 0
    while (ok and i < n) {
        ok = r.text[r.at + i] == word[i]
        i += 1
    }
    if ok {
        r.at += n
    }
    return ok
}

fn __json_hex(r: JsonReader__, at: I32) I32 {
    let v = 0
    for (0..<4) |k| {
        let c = if at + k < r.n { r.text[at + k] } else { 0 }
        let d = if c >= 48 and c <= 57 { c - 48 } else { if c >= 97 and c <= 102 { c - 87 } else { if c >= 65 and c <= 70 { c - 55 } else { -1 } } }
        v = if d < 0 or v < 0 { -1 } else { v * 16 + d }
    }
    return v
}

// Read a string token. Without escapes it stays a span of the input
// (ks, kl); with escapes it is decoded into key and ks is -1.
fn __json_span(r: JsonReader__) Void {
    r.ks = 0
    r.kl = 0
    if __json_peek(r) != 34 {
        __json_fail(r, "expected a string")
        return
    }
    let t = r.text
    let n = r.n
    let start = r.at + 1
    let i = start
    while (i < n) {
        let c = t[i]
        if c == 34 or c == 92 or c < 32 {
            break
        }
        i += 1
    }
    if i < n and t[i] == 34 {
        r.ks = start
        r.kl = i - start
        r.at = i + 1
        return
    }
    let w = __json_writer(i - start + 16)
    for (start..<i) |k| {
        __json_put(w, t[k])
    }
    let done = false
    while (not done) {
        if i >= n {
            r.at = n
            __json_fail(r, "unterminated string")
            done = true
        } else {
            let c = t[i]
            if c == 34 {
                i += 1
                done = true
            } else {
                if c < 32 {
                    r.at = i
                    __json_fail(r, "control character in string")
                    done = true
                } else {
                    if c == 92 {
                        let e = if i + 1 < n { t[i + 1] } else { 0 }
                        i += 2
                        match e {
                            34 => { __json_put(w, 34) },
                            92 => { __json_put(w, 92) },
                            47 => { __json_put(w, 47) },
                            98 => { __json_put(w, 8) },
                            102 => { __json_put(w, 12) },
                            110 => { __json_put(w, 10) },
                            114 => { __json_put(w, 13) },
                            116 => { __json_put(w, 9) },
                            117 => {
                                let h = __json_hex(r, i)
                                if h < 0 {
                                    r.at = i - 2
                                    __json_fail(r, "invalid \\\\u escape")
                                    done = true
                                } else {
                                    __json_put(w, h)
                                    i += 4
                                }
                            },
                            ~> {
                                r.at = i - 2
                                __json_fail(r, "invalid escape")
                                done = true
                            },
                        }
                    } else {
                        __json_put(w, c)
                        i += 1
                    }
                }
            }
        }
    }
    if r.failed == 0 {
        r.at = i
        r.ks = -1
        r.key = Str.from_codes(w.buf, w.n)
    }
}

// Whether the string just read equals names[at ..< at + n].
fn __json_is(r: JsonReader__, at: I32, n: I32) Bool {
    return if r.ks < 0 {
        let ok = r.key.len() == n
        let i = 0
        while (ok and i < n) {
            ok = r.key[i] == r.names[at + i]
            i += 1
        }
        ok
    } else {
        let ok = r.kl == n
        let i = 0
        while (ok and i < n) {
            ok = r.text[r.ks + i] == r.names[at + i]
            i += 1
        }
        ok
    }
}

fn __json_str(r: JsonReader__) Str {
    __json_span(r)
    return if r.ks < 0 { r.key } else { r.text.slice(r.ks, r.ks + r.kl) }
}

fn __json_bool(r: JsonReader__) Bool {
    let c = __json_peek(r)
    return if c == 116 and __json_word(r, "true") {
        true
    } else {
        if not (c == 102 and __json_word(r, "false")) {
            __json_fail(r, "expected true or false")
        }
        false
    }
}

fn __json_null(r: JsonReader__) Bool {
    return __json_peek(r) == 110 and __json_word(r, "null")
}

fn __json_digits(r: JsonReader__, at: I32) I32 {
    let i = at
    while (i < r.n and r.text[i] >= 48 and r.text[i] <= 57) {
        i += 1
    }
    return i
}

// Scan a number token from r.at. Returns its end, or -1 if it is malformed.
// kl is 1 when it has a fraction or an exponent.
fn __json_number_end(r: JsonReader__) I32 {
    let t = r.text
    let i = r.at
    if i < r.n and t[i] == 45 {
        i += 1
    }
    let whole = i
    i = __json_digits(r, i)
    if i == whole or (t[whole] == 48 and i - whole > 1) {
        return -1
    }
    r.kl = 0
    if i < r.n and t[i] == 46 {
        r.kl = 1
        let fraction = i + 1
        i = __json_digits(r, fraction)
        if i == fraction {
            return -1
        }
    }
    if i < r.n and (t[i] == 101 or t[i] == 69) {
        r.kl = 1
        i += 1
        if i < r.n and (t[i] == 43 or t[i] == 45) {
            i += 1
        }
        let exponent = i
        i = __json_digits(r, exponent)
        if i == exponent {
            return -1
        }
    }
    return i
}

fn __json_f64(r: JsonReader__) F64 {
    __json_ws(r)
    let start = r.at
    let end = __json_number_end(r)
    if end < 0 {
        __json_fail(r, "expected a number")
        return 0.0
    }
    r.at = end
    let negative = r.text[start] == 45
    let whole = if negative { start + 1 } else { start }
    return if r.kl == 0 and end - whole <= 15 {
        // Integers below 10^15 are exact in F64: no host call.
        let v: F64 = 0.0
        for (whole..<end) |k| {
            v = v * 10.0 + (r.text[k] - 48).f64()
        }
        if negative { v * -1.0 } else { v }
    } else {
        let v = __json_number(r.text.slice(start, end))
        // (v - v is NaN for an infinity.)
        if v - v != 0.0 {
            r.at = start
            __json_fail(r, "number out of range")
        }
        v
    }
}

fn __json_f32(r: JsonReader__) F32 {
    let start = r.at
    let v = __json_f64(r).f32()
    if v - v != 0.0 {
        r.at = start
        __json_fail(r, "number out of range")
    }
    return v
}

// Integers are read exactly, digit by digit, on the negative side so that
// the minimum I64 fits.
fn __json_i64(r: JsonReader__) I64 {
    __json_ws(r)
    let start = r.at
    let end = __json_number_end(r)
    if end < 0 or r.kl != 0 {
        __json_fail(r, "expected an integer")
        return 0
    }
    let negative = r.text[start] == 45
    let whole = if negative { start + 1 } else { start }
    let v: I64 = 0
    let limit: I64 = -922337203685477580
    let overflow = false
    for (whole..<end) |k| {
        let d = (r.text[k] - 48).i64()
        if v < limit or (v == limit and d > 8) {
            overflow = true
        }
        v = v * 10 - d
    }
    if overflow or (not negative and v == limit * 10 - 8) {
        __json_fail(r, "integer out of range")
        return 0
    }
    r.at = end
    return if negative { v } else { 0 - v }
}

fn __json_i32(r: JsonReader__) I32 {
    __json_ws(r)
    let start = r.at
    let v = __json_i64(r)
    let low: I64 = -2147483648
    let high: I64 = 2147483647
    return if v < low or v > high {
        r.at = start
        __json_fail(r, "integer out of range")
        0
    } else {
        v.i32()
    }
}

fn __json_u32(r: JsonReader__) U32 {
    __json_ws(r)
    let start = r.at
    let v = __json_i64(r)
    let high: I64 = 4294967295
    if v < 0 or v > high {
        r.at = start
        __json_fail(r, "integer out of range")
    }
    return v.u32()
}

// Skip one value of any shape (unknown fields).
fn __json_skip(r: JsonReader__) Void {
    let c = __json_peek(r)
    if c == 123 {
        r.at += 1
        __json_enter(r)
        let more = __json_first(r, 125)
        while (more) {
            __json_span(r)
            __json_colon(r)
            __json_skip(r)
            more = __json_next(r, 125)
        }
    } else {
        if c == 91 {
            r.at += 1
            __json_enter(r)
            let more = __json_first(r, 93)
            while (more) {
                __json_skip(r)
                more = __json_next(r, 93)
            }
        } else {
            if c == 34 {
                __json_span(r)
            } else {
                if c == 116 or c == 102 {
                    let flag = __json_bool(r)
                } else {
                    if not __json_null(r) {
                        let end = __json_number_end(r)
                        if end < 0 {
                            __json_fail(r, "expected a value")
                        } else {
                            r.at = end
                        }
                    }
                }
            }
        }
    }
}

// Skip the remaining fields of an object whose first field was already read.
fn __json_rest(r: JsonReader__) Void {
    let more = __json_next(r, 125)
    while (more) {
        __json_span(r)
        __json_colon(r)
        __json_skip(r)
        more = __json_next(r, 125)
    }
}

fn __json_describe(r: JsonReader__) Str {
    if r.failed == 0 {
        return ""
    }
    let line = 1
    let column = 1
    // A line ends at \\n, \\r\\n, or a lone \\r; a column counts characters
    // (not a surrogate pair's second half).
    for (0..<(r.failed - 1)) |i| {
        let c = r.text[i]
        if c == 10 or (c == 13 and (i + 1 >= r.text.len() or r.text[i + 1] != 10)) {
            line += 1
            column = 1
        } else if c < 56320 or c > 57343 {
            column += 1
        }
    }
    let place = if r.where.len() > 0 { r.where + ": " } else { "" }
    return place + r.reason + " at line " + line.str() + ", column " + column.str()
}

fn __json_writer(capacity: I32) JsonWriter__ {
    return JsonWriter__ { buf: Array[I32].new_default(capacity), n: 0, names: __json_codes(__json_names()) }
}

// Make room for count more code units, so writes can skip the check.
fn __json_reserve(w: JsonWriter__, count: I32) Void {
    if w.n + count > w.buf.len() {
        let grown = Array[I32].new_default(w.n * 2 + count + 16)
        grown.copy_from(0, w.buf, 0, w.n)
        w.buf = grown
    }
}

fn __json_put(w: JsonWriter__, c: I32) Void {
    __json_reserve(w, 1)
    w.buf[w.n] = c
    w.n += 1
}

fn __json_raw(w: JsonWriter__, s: Str) Void {
    let n = s.len()
    __json_reserve(w, n)
    for (0..<n) |i| {
        w.buf[w.n + i] = s[i]
    }
    w.n += n
}

// prefix, then "name": with the name copied from the table in one array.copy.
fn __json_name(w: JsonWriter__, prefix: I32, at: I32, n: I32) Void {
    __json_reserve(w, n + 4)
    let o = w.n
    if prefix != 0 {
        w.buf[o] = prefix
        o += 1
    }
    w.buf[o] = 34
    w.buf.copy_from(o + 1, w.names, at, n)
    w.buf[o + n + 1] = 34
    w.buf[o + n + 2] = 58
    w.n = o + n + 3
}

// "name", as an enum value.
fn __json_tag(w: JsonWriter__, at: I32, n: I32) Void {
    __json_reserve(w, n + 2)
    w.buf[w.n] = 34
    w.buf.copy_from(w.n + 1, w.names, at, n)
    w.buf[w.n + n + 1] = 34
    w.n += n + 2
}

fn __json_hex_digit(v: I32) I32 {
    return if v < 10 { v + 48 } else { v + 87 }
}

fn __json_put_str(w: JsonWriter__, s: Str) Void {
    let n = s.len()
    __json_reserve(w, n + 2)
    w.buf[w.n] = 34
    w.n += 1
    let i = 0
    // Plain characters copy straight into reserved space.
    while (i < n) {
        let c = s[i]
        if c == 34 or c == 92 or c < 32 or (c >= 55296 and c <= 57343) {
            break
        }
        w.buf[w.n] = c
        w.n += 1
        i += 1
    }
    while (i < n) {
        let c = s[i]
        i += 1
        if c == 34 or c == 92 {
            __json_put(w, 92)
            __json_put(w, c)
        } else {
            if c >= 55296 and c <= 57343 {
                // A surrogate pair as it is; a lone surrogate escaped, as JSON.stringify does.
                if c <= 56319 and i < n and s[i] >= 56320 and s[i] <= 57343 {
                    __json_put(w, c)
                    __json_put(w, s[i])
                    i += 1
                } else {
                    __json_raw(w, "\\\\u")
                    __json_put(w, __json_hex_digit(c >> 12))
                    __json_put(w, __json_hex_digit((c >> 8) & 15))
                    __json_put(w, __json_hex_digit((c >> 4) & 15))
                    __json_put(w, __json_hex_digit(c & 15))
                }
            } else if c >= 32 {
                __json_put(w, c)
            } else {
                match c {
                    10 => { __json_raw(w, "\\\\n") },
                    13 => { __json_raw(w, "\\\\r") },
                    9 => { __json_raw(w, "\\\\t") },
                    ~> {
                        __json_raw(w, "\\\\u00")
                        __json_put(w, __json_hex_digit(c >> 4))
                        __json_put(w, __json_hex_digit(c & 15))
                    },
                }
            }
        }
    }
    __json_put(w, 34)
}

fn __json_put_i64(w: JsonWriter__, v: I64) Void {
    __json_reserve(w, 20)
    if v < 0 {
        w.buf[w.n] = 45
        w.n += 1
    }
    // Digits of |v|, worked out on the negative side so the minimum I64 fits.
    let m = if v < 0 { v } else { 0 - v }
    let start = w.n
    let more = true
    while (more) {
        w.buf[w.n] = 48 - (m % 10).i32()
        w.n += 1
        m = m / 10
        more = m != 0
    }
    let a = start
    let b = w.n - 1
    while (a < b) {
        let c = w.buf[a]
        w.buf[a] = w.buf[b]
        w.buf[b] = c
        a += 1
        b -= 1
    }
}

fn __json_put_f64(w: JsonWriter__, x: F64) Void {
    if x > -9007199254740992.0 and x < 9007199254740992.0 {
        let whole = x.i64()
        if whole.f64() == x {
            __json_put_i64(w, whole)
            return
        }
    }
    __json_raw(w, __json_float_text(x))
}

fn __json_put_f32(w: JsonWriter__, x: F32) Void {
    let wide = x.f64()
    if wide > -16777216.0 and wide < 16777216.0 and wide.i64().f64() == wide {
        __json_put_i64(w, wide.i64())
    } else {
        if wide - wide == 0.0 {
            __json_raw(w, x.str())
        } else {
            __json_raw(w, "null")
        }
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Key",`//! What a key of \`std:Map\` and \`std:Set\` does: \`using Key from std:Key\`.
//!
//! \`Key\` is a protocol: \`a.same(b)\` says whether two are one key, and keys
//! that are the same have the same \`a.hash()\`. The integers, Bool and Str
//! implement it here (not the floats: NaN is not itself); a type of your own
//! implements it:
//!
//! \`\`\`
//! struct Cell[Key]:
//!     | x: I32
//!     | y: I32
//! fn Key[Cell].hash |c| () I32 => c.x * 31 + c.y
//! fn Key[Cell].same |a| (b: Cell) Bool => a.x == b.x and a.y == b.y
//! \`\`\`

mod Key {
    /// \`&\` is the type implementing it. (The map mixes a hash's bits itself.)
    proto &:
        | hash() I32
        | same(&) Bool

    fn Key[I32].hash |a| () I32 => a
    fn Key[I32].same |a| (b: I32) Bool => a == b
    fn Key[U32].hash |a| () I32 => a.i32()
    fn Key[U32].same |a| (b: U32) Bool => a == b
    fn Key[I64].hash |a| () I32 => (a ^ (a >>> 32)).i32()
    fn Key[I64].same |a| (b: I64) Bool => a == b
    fn Key[U64].hash |a| () I32 => (a ^ (a >> 32)).i32()
    fn Key[U64].same |a| (b: U64) Bool => a == b
    fn Key[Bool].hash |a| () I32 => if a { 1 } else { 0 }
    fn Key[Bool].same |a| (b: Bool) Bool => a == b

    /// FNV-1a over its code units, one call to the host.
    fn Key[Str].hash |a| () I32 {
        let f: fun(Str) I32 = @es/\\ (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; } \\/
        return f(a)
    }
    fn Key[Str].same |a| (b: Str) Bool => a == b
}
`.replaceAll("@@IR_WASM@@",w)],["std:List",`mod List[T] {
    // Persistent edits; the input remains unchanged.
    fn append(self: Array[T], value: T) Array[T] {
        let result = Array[T].new(self.len() + 1, value)
        let i = 0
        while (i < self.len()) { result[i] = self[i]; i += 1 }
        return result
    }
    fn remove_at(self: Array[T], index: I32) Array[T] {
        return if index < 0 or index >= self.len() { self } else {
            let result = Array[T].new(self.len() - 1, self[0])
            let i = 0
            while (i < result.len()) { result[i] = self[if i < index { i } else { i + 1 }]; i += 1 }
            result
        }
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:LiteralDefaults",`// std/LiteralDefaults.utu \u2014 default static type for each literal syntax kind
//
// The compiler reads <ir-literal-defaults> during type inference to decide
// what \`data-type-name\` to stamp on every literal.  Each <ir-default kind="X"
// type-name="Y"/> says: a literal whose parse-kind is X is typed as Y.
//
// Changing a default is a stdlib edit, not a compiler edit.  To make int
// literals default to I64, swap the line below; nothing else needs to move.
//
// \`adopts\` lists the types a literal of that kind may take on when its context
// declares one \u2014 \`let x: I64 = 0\` types the literal as I64 rather than
// defaulting to I32 and then failing.  The default only applies when nothing
// better is known.
//
// An int literal may also adopt F32/F64 where context asks for a float
// (\`fillRect(0, 0, 10, 10)\`); it still defaults to I32 on its own.
//
// This list is nominal, not representational: \`Bool\` is a wasm i32 like \`I32\`
// is, but it is not in \`adopts\` for int, so \`takes_bool(1)\` is still an error.
// Sharing a representation must never make two types interchangeable \u2014 see
// TYPES.md.

mod LiteralDefaults {
    type LiteralDefaults = @ir/\\
      <ir-literal-defaults>
        <ir-default kind="int" type-name="I32" adopts="I32 U32 I64 U64 M32 M64 F32 F64"/>
        <ir-default kind="float" type-name="F64" adopts="F32 F64"/>
        <ir-default kind="bool" type-name="Bool"/>
        <ir-default kind="string" type-name="Str"/>
        <ir-default kind="string-multi" type-name="Str"/>
        <ir-default kind="null" type-name="null"/>
      </ir-literal-defaults>
    \\/
}
`.replaceAll("@@IR_WASM@@",w)],["std:M128",`// std/M128.utu \u2014 M128 bitmask type module
// & is a 128-bit SIMD mask value (same wasm representation as V128).
// Used for lane-selection in SIMD operations.
// Supports bitwise ops; lanes of all-zeros/all-ones, as std/Simd.utu's
// comparisons make them (I32x4.lt), and its select, bitmask and all_true read them.

mod M128 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn zero() & => @ir/\\ <ir-v128-const data-type-name="M128" bytes="0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0"/> \\/;
    fn ones() & => @ir/\\ <ir-v128-const data-type-name="M128" bytes="255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255"/> \\/;

    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/;
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/;
    fn &:eq   |a, b| & => @ir/\\ <ir-v128-not><ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor></ir-v128-not> \\/;
    fn &:ne   |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/;

    // Select lanes from two vectors using this mask (all-ones = take from a, all-zeros = take from b).
    fn bitselect(a: M128, b: M128, mask: M128) M128 => @ir/\\ <ir-v128-bitselect>
            <ir-ident name="a"/>
            <ir-ident name="b"/>
            <ir-ident name="mask"/>
        </ir-v128-bitselect> \\/;
    fn andnot(a: M128, b: M128) M128 => @ir/\\ <ir-v128-andnot><ir-ident name="a"/><ir-ident name="b"/></ir-v128-andnot> \\/;
    fn any_true(a: M128) Bool => @ir/\\ <ir-v128-any-true><ir-ident name="a"/></ir-v128-any-true> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:M32",`// std/M32.utu \u2014 M32 bitmask type module
// & is a 32-bit bitmask value (same wasm representation as I32).
// Intended for use as a lane-selection mask, not a general integer.
// Supports bitwise and comparison ops; arithmetic (add/sub/mul) is excluded.
// A mask has no sign: \`>>\` is a logical shift, the same as \`>>>\` (zeros in).

mod M32 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i32"/> \\/

    fn &:band |a, b| & => @ir/\\ <ir-i32-and><ir-ident name="a"/><ir-ident name="b"/></ir-i32-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-i32-or><ir-ident name="a"/><ir-ident name="b"/></ir-i32-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-i32-xor><ir-ident name="a"/><ir-ident name="b"/></ir-i32-xor> \\/;
    // wasm has no bitwise not; synthesise it as xor with the all-ones mask.
    fn &:bnot |a| & => @ir/\\ <ir-i32-xor><ir-ident name="a"/><ir-lit kind="int" type-name="I32" value="-1"/></ir-i32-xor> \\/;
    fn &:shl  |a, b| & => @ir/\\ <ir-i32-shl><ir-ident name="a"/><ir-ident name="b"/></ir-i32-shl> \\/;
    fn &:shr  |a, b| & => @ir/\\ <ir-i32-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32-shr-u> \\/;
    fn &:ushr |a, b| & => @ir/\\ <ir-i32-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32-shr-u> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-i32-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i32-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-i32-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i32-ne> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:M64",`// std/M64.utu \u2014 M64 bitmask type module
// & is a 64-bit bitmask value (same wasm representation as I64).
// Intended for use as a lane-selection mask, not a general integer.
// Supports bitwise and comparison ops; arithmetic (add/sub/mul) is excluded.
// A mask has no sign: \`>>\` is a logical shift, the same as \`>>>\` (zeros in).

mod M64 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i64"/> \\/

    fn &:band |a, b| & => @ir/\\ <ir-i64-and><ir-ident name="a"/><ir-ident name="b"/></ir-i64-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-i64-or><ir-ident name="a"/><ir-ident name="b"/></ir-i64-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-i64-xor><ir-ident name="a"/><ir-ident name="b"/></ir-i64-xor> \\/;
    // wasm has no bitwise not; synthesise it as xor with the all-ones mask.
    fn &:bnot |a| & => @ir/\\ <ir-i64-xor><ir-ident name="a"/><ir-lit kind="int" type-name="I64" value="-1"/></ir-i64-xor> \\/;
    fn &:shl  |a, b| & => @ir/\\ <ir-i64-shl><ir-ident name="a"/><ir-ident name="b"/></ir-i64-shl> \\/;
    fn &:shr  |a, b| & => @ir/\\ <ir-i64-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-i64-shr-u> \\/;
    fn &:ushr |a, b| & => @ir/\\ <ir-i64-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-i64-shr-u> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-i64-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i64-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-i64-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i64-ne> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:Map",`//! Keys of any type that implements \`Key\` to values of any type:
//! \`using Map from std:Map\`.
//!
//! \`\`\`
//! let names = Map[I64, Str].new()
//! names.set(7, "seven")
//! names.get(7, "?")       // seven
//! names.get(8, "?")       // ?: absent
//! names.remove(7)         // true
//! \`\`\`
//!
//! The integers, Bool and Str are keys; \`std:Key\` says how a type of your own
//! is. Open addressing over a power-of-two table, at most half full, each
//! key's hash kept. \`std:StrMap\` and \`std:IntMap\` are smaller for their keys.

using Key from std:Key

mod Map[K[Key], V] {
    struct &:
        | slots: Array[K]
        | values: Array[V]
        | full: Array[I32]
        | hashes: Array[I32]
        | count: I32

    /// An empty map.
    fn &.new() & {
        return &{ slots: [], values: [], full: Array[I32].new(0, 0), hashes: Array[I32].new(0, 0), count: 0 }
    }

    /// How many keys it has.
    fn &.len |self| () I32 { return self.count }

    /// Whether it has \`key\`.
    fn &.has |self| (key: K) Bool {
        if self.count == 0 { return false }
        return self.full[self.slot(key, mix(key.hash()))] != 0
    }

    /// The value of \`key\`, or \`missing\` when it has none.
    fn &.get |self| (key: K, missing: V) V {
        if self.count == 0 { return missing }
        let i = self.slot(key, mix(key.hash()))
        return if self.full[i] == 0 { missing } else { self.values[i] }
    }

    /// \`key\`'s value is now \`value\`.
    fn &.set |self| (key: K, value: V) Void {
        let h = mix(key.hash())
        let i = if self.full.len() > 0 { self.slot(key, h) } else { -1 }
        if i < 0 or self.full[i] == 0 {
            // A new key: room for it first.
            if (self.count + 1) * 2 > self.full.len() {
                self.grow(key, value)
                i = self.slot(key, h)
            }
            self.full[i] = 1
            self.slots[i] = key
            self.hashes[i] = h
            self.count += 1
        }
        self.values[i] = value
    }

    /// Removes \`key\`; whether it had one. (The key and its value stay
    /// referenced until another takes their slot.)
    fn &.remove |self| (key: K) Bool {
        if self.count == 0 { return false }
        let mask = self.full.len() - 1
        let i = self.slot(key, mix(key.hash()))
        if self.full[i] == 0 { return false }
        // Backward-shift deletion: later keys of the run move up, so no tombstones.
        let j = i
        while (true) {
            j = (j + 1) & mask
            if self.full[j] == 0 { break }
            let home = self.hashes[j] & mask
            // Move j's key to the hole at i unless its home lies in (i, j].
            let stays = if i <= j { home > i and home <= j } else { home > i or home <= j }
            if not stays {
                self.slots[i] = self.slots[j]
                self.hashes[i] = self.hashes[j]
                self.values[i] = self.values[j]
                i = j
            }
        }
        self.full[i] = 0
        self.count -= 1
        return true
    }

    /// Its keys, in no particular order.
    fn &.keys |self| () Array[K] {
        if self.count == 0 { return [] }
        let out = Array[K].new(self.count, self.slots[0])
        let k = 0
        for (0 ..< self.full.len()) |i| {
            if self.full[i] != 0 {
                out[k] = self.slots[i]
                k += 1
            }
        }
        return out
    }

    // The slot of \`key\` (hash \`h\`), or the empty one where it would go.
    fn &.slot |self| (key: K, h: I32) I32 {
        let mask = self.full.len() - 1
        let i = h & mask
        while (self.full[i] != 0 and not (self.hashes[i] == h and self.slots[i].same(key))) { i = (i + 1) & mask }
        return i
    }

    // Twice the room (16 at first); \`key\` and \`value\` fill the new slots.
    fn &.grow |self| (key: K, value: V) Void {
        let slots = self.slots
        let values = self.values
        let full = self.full
        let hashes = self.hashes
        let n = if full.len() == 0 { 16 } else { full.len() * 2 }
        self.slots = Array[K].new(n, key)
        self.values = Array[V].new(n, value)
        self.full = Array[I32].new(n, 0)
        self.hashes = Array[I32].new(n, 0)
        for (0 ..< full.len()) |i| {
            if full[i] != 0 {
                let j = hashes[i] & (n - 1)
                while (self.full[j] != 0) { j = (j + 1) & (n - 1) }
                self.full[j] = 1
                self.slots[j] = slots[i]
                self.hashes[j] = hashes[i]
                self.values[j] = values[i]
            }
        }
    }

    // A hash's bits spread to the low ones, which choose the slot: strided keys do not pile up.
    fn mix(h: I32) I32 {
        let x = h * -1640531535
        return x ^ (x >>> 15)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:NumberField",`// Keep the user's draft, including empty/invalid text, separate from a number.
mod NumberField {
    struct &:
        | text: Str
    fn &.new(text: Str) & { return &{ text: text } }
    fn &.valid |self| (min: F64, max: F64) Bool {
        let check: fun(Str, F64, F64) Bool = @es/\\ (text,min,max)=>text.trim()!==''&&Number.isFinite(Number(text))&&Number(text)>=min&&Number(text)<=max \\/
        return check(self.text,min,max)
    }
    fn &.value |self| () F64 {
        let parse: fun(Str) F64 = @es/\\ text=>Number(text) \\/
        return parse(self.text)
    }
    fn &.error |self| (min: F64, max: F64) Str {
        return if self.valid(min,max) { "" } else { "Enter a number within the allowed range." }
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Ord",`//! An order, for bounded modules: \`using Ord from std:Ord;\` and
//! \`using Order from std:Ord;\`.
//!
//! \`Ord\` is a protocol: \`a.cmp(b)\` is negative when a comes first, zero
//! when they tie, positive when b does. The numbers and Str implement it
//! here; a type of your own implements it with \`fn Ord[T].cmp\`. \`Order\`
//! is what a bounded module does with it, for any T that implements Ord:
//! each call is T's own \`cmp\`, chosen when the module is instantiated.
//!
//! \`\`\`
//! Order[I32].max(3, 9);                 // 9
//! let words = ["pear", "fig", "apple"];
//! Order[Str].sort(words);               // apple fig pear
//! Order[Str].search(words, "fig");      // 1
//! \`\`\`

mod Ord {
    /// \`&\` is the type implementing it: an I32 compares with an I32.
    proto &:
        | cmp(&) I32

    fn Ord[I32].cmp |a| (b: I32) I32 { return if a < b { -1 } else if a > b { 1 } else { 0 } }
    fn Ord[U32].cmp |a| (b: U32) I32 { return if a < b { -1 } else if a > b { 1 } else { 0 } }
    fn Ord[I64].cmp |a| (b: I64) I32 { return if a < b { -1 } else if a > b { 1 } else { 0 } }
    fn Ord[U64].cmp |a| (b: U64) I32 { return if a < b { -1 } else if a > b { 1 } else { 0 } }
    /// NaN ties with everything.
    fn Ord[F32].cmp |a| (b: F32) I32 { return if a < b { -1 } else if a > b { 1 } else { 0 } }
    /// NaN ties with everything.
    fn Ord[F64].cmp |a| (b: F64) I32 { return if a < b { -1 } else if a > b { 1 } else { 0 } }

    /// By UTF-16 code units, as JavaScript's \`<\` orders strings.
    fn Ord[Str].cmp |a| (b: Str) I32 {
        let n = if a.len() < b.len() { a.len() } else { b.len() }
        for (0 ..< n) |i| {
            if a[i] != b[i] { return a[i] - b[i] }
        }
        return a.len() - b.len()
    }
}

mod Order[T[Ord]] {
    /// The greater of two (a, when they tie).
    fn max(a: T, b: T) T { return if b.cmp(a) > 0 { b } else { a } }

    /// The lesser of two (a, when they tie).
    fn min(a: T, b: T) T { return if b.cmp(a) < 0 { b } else { a } }

    /// \`x\`, or the nearer of \`low\` and \`high\` when it is outside them.
    /// With \`low\` after \`high\`: \`low\` when \`x\` is before \`low\`, else \`high\`.
    fn clamp(x: T, low: T, high: T) T {
        return if x.cmp(low) < 0 { low } else if x.cmp(high) > 0 { high } else { x }
    }

    /// Whether each element comes before or ties with the next.
    fn is_sorted(xs: Array[T]) Bool {
        for (1 ..< xs.len()) |i| {
            if xs[i - 1].cmp(xs[i]) > 0 { return false }
        }
        return true
    }

    /// Sorts \`xs\` in place, first to last, keeping ties in their order: a
    /// merge sort, O(n log n).
    fn sort(xs: Array[T]) Void {
        let n = xs.len()
        if n < 2 { return }
        let from = xs
        let to = Array[T].new(n, xs[0])
        let width = 1
        let back = false   // whether the sorted run is in the copy, not xs
        while (width < n) {
            let lo = 0
            while (lo < n) {
                let mid = if lo + width < n { lo + width } else { n }
                let hi = if mid + width < n { mid + width } else { n }
                let i = lo
                let j = mid
                for (lo ..< hi) |k| {
                    if i < mid and (j >= hi or from[i].cmp(from[j]) <= 0) {
                        to[k] = from[i]
                        i += 1
                    } else {
                        to[k] = from[j]
                        j += 1
                    }
                }
                lo = hi
            }
            let t = from
            from = to
            to = t
            back = not back
            width *= 2
        }
        if back { for (0 ..< n) |k| { xs[k] = from[k] } }
    }

    /// Where \`x\` is in sorted \`xs\`, or -1.
    fn search(xs: Array[T], x: T) I32 {
        let lo = 0
        let hi = xs.len()
        while (lo < hi) {
            let mid = lo + (hi - lo) / 2
            let c = xs[mid].cmp(x)
            if c == 0 { return mid }
            if c < 0 { lo = mid + 1 } else { hi = mid }
        }
        return -1
    }

    /// The greatest element of \`xs\`, the first of those that tie; \`xs\` is not empty.
    fn max_of(xs: Array[T]) T {
        let best = xs[0]
        for (1 ..< xs.len()) |i| { if xs[i].cmp(best) > 0 { best = xs[i] } }
        return best
    }

    /// The least element of \`xs\`, the first of those that tie; \`xs\` is not empty.
    fn min_of(xs: Array[T]) T {
        let best = xs[0]
        for (1 ..< xs.len()) |i| { if xs[i].cmp(best) < 0 { best = xs[i] } }
        return best
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:PersistentSegmentTree",`// Immutable versions of an ordered monoid index. Point updates share untouched
// branches, allocating O(log n) new nodes. combine must be pure and associative.
mod PersistentSegmentTree[T] {
    struct Node:
        | value: T
        | left: ?Node
        | right: ?Node

    struct &:
        | root: ?Node
        | length: I32
        | identity: T

    fn build(values: Array[T], start: I32, end_: I32, combine: fun(T, T) T) ?Node {
        if start == end_ { return null }
        if end_ - start == 1 {
            return Node { value: values[start], left: null, right: null }
        }
        let mid = start + (end_ - start) / 2
        let left = build(values, start, mid, combine) orelse fatal
        let right = build(values, mid, end_, combine) orelse fatal
        return Node { value: combine(left.value, right.value), left: left, right: right }
    }

    fn &.new(values: Array[T], identity: T, combine: fun(T, T) T) & {
        return &{ root: build(values, 0, values.len(), combine), length: values.len(), identity: identity }
    }

    fn replace(node: Node, start: I32, end_: I32, index: I32, value: T, combine: fun(T, T) T) Node {
        if end_ - start == 1 {
            return Node { value: value, left: null, right: null }
        }
        let mid = start + (end_ - start) / 2
        let left = node.left orelse fatal
        let right = node.right orelse fatal
        if index < mid {
            left = replace(left, start, mid, index, value, combine)
        } else {
            right = replace(right, mid, end_, index, value, combine)
        }
        return Node { value: combine(left.value, right.value), left: left, right: right }
    }

    fn &.set |self| (index: I32, value: T, combine: fun(T, T) T) & {
        if index < 0 or index >= self.length { fatal }
        return &{
            root: replace(self.root orelse fatal, 0, self.length, index, value, combine),
            length: self.length,
            identity: self.identity,
        }
    }

    fn range(node: ?Node, start: I32, end_: I32, low: I32, high: I32, identity: T, combine: fun(T, T) T) T {
        if low >= end_ or high <= start { return identity }
        let current = node orelse fatal
        if low <= start and end_ <= high { return current.value }
        let mid = start + (end_ - start) / 2
        return combine(
            range(current.left, start, mid, low, high, identity, combine),
            range(current.right, mid, end_, low, high, identity, combine)
        )
    }

    fn &.query |self| (start: I32, end_: I32, combine: fun(T, T) T) T {
        if start < 0 or end_ < start or end_ > self.length { fatal }
        return range(self.root, 0, self.length, start, end_, self.identity, combine)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Prelude",`// std/prelude.utu \u2014 automatically injected into every compilation
//
// Every name listed here is visible in user code without an explicit \`using\`.
// The compiler prepends these modules before processing any file.
//
// Scalar value types (stack-allocated, never nullable):
//   I32, U32, I64, U64 \u2014 signed/unsigned integers
//   F32, F64           \u2014 floating-point
//   Bool               \u2014 boolean (I32 underneath, 0=false 1=true)
//   M32, M64, M128     \u2014 bitmask integers (32/64/128-bit)
//   V128               \u2014 128-bit SIMD vector
//
// Reference types (heap-allocated, nullable via ?T):
//   Str                \u2014 Binaryen stringref-backed host string
//   Externref          \u2014 opaque host (JavaScript) reference
//   I31                \u2014 31-bit integer packed into a GC reference
//
// Generic collections:
//   Array              \u2014 mutable GC Array, parameterised by element type
//   Result[T, E]       \u2014 a value or an error; \`try\` passes the error on
//
// Compiler directives:
//   Promise[T]        \u2014 a real JavaScript promise, held as an externref
//   Stream[T]         \u2014 a real JavaScript async iterable, read with \`await for\`
//   LiteralDefaults   \u2014 \`<ir-literal-defaults>\` map for type inference

using I32              from std:I32
using U32              from std:U32
using I64              from std:I64
using U64              from std:U64
using F32              from std:F32
using F64              from std:F64
using Bool             from std:Bool
using M32              from std:M32
using M64              from std:M64
using M128             from std:M128
using V128             from std:V128
using Str              from std:Str
using Externref        from std:Externref
using I31              from std:I31
using Array            from std:Array
using Promise          from std:Promise
using Stream           from std:Stream
using LiteralDefaults from std:LiteralDefaults
using Group from std:Group
using Result from std:Result
using wutu from std:wutu
using Component from std:wutu
using gpu from std:Gpu
`.replaceAll("@@IR_WASM@@",w)],["std:Promise",`// std/Promise.utu \u2014 Promise[T]
//
// & maps to WebAssembly externref, so a \`Promise[T]\` IS a real JavaScript
// promise. Nothing is wrapped, boxed, or marshalled: a promise obtained from
// \`fetch\` is the same object utu passes back to JS, and a promise utu produces
// is directly \`await\`-able from JS.
//
// This is the same decision as \`cl\` \u2014 see new_spec2.md. Many distinct nominal
// types share the Externref representation (TYPES.md), so \`Promise[Str]\` and
// \`Promise[I32]\` are different utu types that the typechecker keeps apart while
// codegen treats both as externref.
//
// Two ways to consume one:
//
//   p.then(cl(v) { \u2026 })   works on every JS host, no suspension involved
//   await p               straight-line code; needs a JSPI-capable host
//
// \`then\` is the portable floor and \`await\` is the ergonomic layer over it.

mod Promise[T1] {
    type & = @ir/\\ <@@IR_WASM@@ref type-repr="wasm-externref"/> \\/

    // Subscribe to fulfilment. \`on_value\` is a \`cl\`, so it is already a JS
    // function \u2014 the host hands it straight to \`p.then\` with nothing between.
    // Both operands are externref whatever T1 is, so this needs one host
    // import rather than one per instantiation.
    // On rejection: with a \`catch\` on the same promise, attached before it
    // settles, only that \`catch\` runs. Without one, the rejection is reported
    // as unhandled, as JS's \`p.then(f)\` would. A trap in \`on_value\` is reported.
    fn &.then |self| (on_value: cl(T1) Void) Void => @ir/\\ <ir-promise-then><ir-ident name="self"/><ir-ident name="on_value"/></ir-promise-then> \\/;

    // Subscribe to rejection. The reason is an opaque host value. Marks the
    // promise handled, so a \`then\` on it no longer reports the rejection.
    fn &.catch |self| (on_error: cl(Externref) Void) Void => @ir/\\ <ir-promise-catch><ir-ident name="self"/><ir-ident name="on_error"/></ir-promise-catch> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:Random",`//! Seeded random numbers: \`using Random from std:Random;\`.
//!
//! xoshiro128\\*\\* (Blackman and Vigna), in utu: the same seed gives the
//! same numbers on every host, and nothing crosses to JavaScript (unless
//! the seed comes from the host, with \`from_host\`).
//!
//! \`\`\`
//! let r = Random.new(42);
//! r.int(1, 7);   // a die
//! r.float();     // in [0, 1)
//! \`\`\`

mod Random {
    struct &:
        | a : I32
        | b : I32
        | c : I32
        | d : I32

    /// A generator seeded with \`seed\`: the state is filled by splitmix32, so
    /// nearby seeds give unrelated numbers.
    fn &.new(seed: I32) & { return seeded(seed) }

    /// A generator seeded from the host's randomness (\`crypto.getRandomValues\`).
    fn &.from_host() & {
        let seed: fun() I32 = @es/\\ () => crypto.getRandomValues(new Int32Array(1))[0] \\/
        return seeded(seed())
    }

    /// The next 32 random bits.
    fn &.bits |self| () I32 {
        let result = rotl(self.b * 5, 7) * 9
        let t = self.b << 9
        self.c = self.c ^ self.a
        self.d = self.d ^ self.b
        self.b = self.b ^ self.c
        self.a = self.a ^ self.d
        self.c = self.c ^ t
        self.d = rotl(self.d, 11)
        return result
    }

    /// A number in [0, 1), with 32 random bits.
    fn &.float |self| () F64 {
        return self.bits().u32().f64() / 4294967296.0
    }

    /// An integer in [\`low\`, \`high\`), every one equally likely (empty: \`low\`).
    fn &.int |self| (low: I32, high: I32) I32 {
        if high <= low { return low }
        let span = (high - low).u32().u64()
        // Lemire's method: a multiply, and a retry only when a value would be biased.
        let product = self.bits().u32().u64() * span
        let fraction = product.u32()
        if fraction < span.u32() {
            let threshold = (0.u32() - span.u32()) % span.u32()
            while (fraction < threshold) {
                product = self.bits().u32().u64() * span
                fraction = product.u32()
            }
        }
        return low + (product >> 32.u64()).i32()
    }

    /// True with probability \`p\`.
    fn &.chance |self| (p: F64) Bool { return self.float() < p }

    fn seeded(seed: I32) & {
        let s = seed + -1640531527
        return &{ a: mix(s), b: mix(s + -1640531527), c: mix(s - 1013904242), d: mix(s + 626627285) }
    }

    // splitmix32's output function.
    fn mix(x: I32) I32 {
        let z = x
        z = (z ^ (z >>> 16)) * -2048144789
        z = (z ^ (z >>> 13)) * -1028477387
        return z ^ (z >>> 16)
    }

    fn rotl(x: I32, k: I32) I32 { return (x << k) | (x >>> (32 - k)) }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Result",`//! \`Result[T, E]\`: a value of type T, or the error E that kept it from being
//! made. It is for failures a caller should expect (input that does not
//! parse, a key that is missing); a bug stays \`fatal\` or \`assert\`.
//!
//! \`\`\`
//! fn half(n: I32) Result[I32, Str] {
//!     if n % 2 != 0 { return Result[I32, Str].err("odd"); };
//!     Result[I32, Str].ok(n / 2);
//! }
//!
//! fn quarter(n: I32) Result[I32, Str] {
//!     let h = try half(n);           // half's error is quarter's
//!     half(h);
//! }
//! \`\`\`
//!
//! \`try r\` is r's value when it is ok; otherwise the function returns r's
//! error, running its pending \`errdefer\`s and \`defer\`s, newest first. The
//! function must return a Result with the same error type.
//!
//! It is an ordinary struct. The field not given holds Wasm's default (zero,
//! or null for a reference) and is never read: fields whose names start with
//! \`_\` belong to the standard library, so a program cannot see them.
mod Result[T, E] {
    struct &:
        | _ok: Bool
        | _value: T
        | _error: E

    /// A success holding \`value\`.
    fn &.ok(value: T) & { return &{ _ok: true, _value: value } }

    /// A failure holding \`error\`.
    fn &.err(error: E) & { return &{ _ok: false, _error: error } }

    fn &.is_ok |self| () Bool { return self._ok }

    fn &.is_err |self| () Bool { return not self._ok }

    /// The value; fatal when it is an error.
    fn &.value |self| () T {
        if not self._ok { fatal }
        return self._value
    }

    /// The error; fatal when it is a value.
    fn &.error |self| () E {
        if self._ok { fatal }
        return self._error
    }

    /// The value, or \`fallback\` when it is an error.
    fn &.value_or |self| (fallback: T) T { return if self._ok { self._value } else { fallback } }
}
`.replaceAll("@@IR_WASM@@",w)],["std:SegmentTree",`// An ordered monoid index. combine must be associative and identity neutral.
// Build O(n), point replacement / half-open range query O(log n), space O(n).
mod SegmentTree[T] {
    struct &:
        | nodes: Array[T]
        | size: I32
        | length: I32
        | identity: T

    fn &.new(values: Array[T], identity: T, combine: fun(T, T) T) & {
        let size = 1
        while (size < values.len()) {
            if size > 536870911 { fatal }
            size *= 2
        }
        let nodes = Array[T].new(size * 2, identity)
        values each |value, index| {
            nodes[size + index.i64().i32()] = value
        }
        let i = size - 1
        while (i > 0) {
            nodes[i] = combine(nodes[i * 2], nodes[i * 2 + 1])
            i -= 1
        }
        return &{ nodes: nodes, size: size, length: values.len(), identity: identity }
    }

    fn &.set |self| (index: I32, value: T, combine: fun(T, T) T) Void {
        if index < 0 or index >= self.length { fatal }
        let i = self.size + index
        self.nodes[i] = value
        while (i > 1) {
            i /= 2
            self.nodes[i] = combine(self.nodes[i * 2], self.nodes[i * 2 + 1])
        }
    }

    fn &.query |self| (start: I32, end_: I32, combine: fun(T, T) T) T {
        if start < 0 or end_ < start or end_ > self.length { fatal }
        let left = start + self.size
        let right = end_ + self.size
        let before = self.identity
        let after = self.identity
        while (left < right) {
            if left % 2 == 1 {
                before = combine(before, self.nodes[left])
                left += 1
            }
            if right % 2 == 1 {
                right -= 1
                after = combine(self.nodes[right], after)
            }
            left /= 2
            right /= 2
        }
        return combine(before, after)
    }

    // First index whose inclusive prefix satisfies a monotone false->true predicate.
    // Returns length if no prefix satisfies it; requires nonempty-prefix semantics.
    fn &.first_prefix |self| (matches: fun(T) Bool, combine: fun(T, T) T) I32 {
        if self.length == 0 or not matches(self.nodes[1]) { return self.length }
        let i = 1
        let before = self.identity
        while (i < self.size) {
            let candidate = combine(before, self.nodes[i * 2])
            if matches(candidate) {
                i *= 2
            } else {
                before = candidate
                i = i * 2 + 1
            }
        }
        return i - self.size
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Set",`//! Distinct values of any type that implements \`Key\`: \`using Set from std:Set\`.
//!
//! \`\`\`
//! let seen = Set[Str].new()
//! seen.add("a")           // true: it is new
//! seen.add("a")           // false
//! seen.has("a")           // true
//! \`\`\`
//!
//! The integers, Bool and Str are keys; \`std:Key\` says how a type of your own
//! is. It is a \`std:Map\` whose values say nothing.

using Key from std:Key
using Map from std:Map

mod Set[K[Key]] {
    struct &:
        | map: Map[K, Bool]

    /// An empty set.
    fn &.new() & { return &{ map: Map[K, Bool].new() } }

    /// How many values it has.
    fn &.len |self| () I32 { return self.map.len() }

    /// Whether it has \`value\`.
    fn &.has |self| (value: K) Bool { return self.map.has(value) }

    /// Adds \`value\`; whether it is new.
    fn &.add |self| (value: K) Bool {
        let before = self.map.len()
        self.map.set(value, true)
        return self.map.len() > before
    }

    /// Removes \`value\`; whether it had it.
    fn &.remove |self| (value: K) Bool { return self.map.remove(value) }

    /// Its values, in no particular order.
    fn &.values |self| () Array[K] { return self.map.keys() }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Simd",`// std/Simd.utu \u2014 vectors of lanes: 128-bit SIMD values (wasm v128), one type
// per lane interpretation. Each is a V128 underneath (\`v.bits()\`,
// \`I32x4.from_bits(b)\`); a mem's \`load_v128(i)\` gives the one of its element.
// Signed and unsigned lanes are different types, as I32 and U32 are: lt, min,
// shr and extract of a U32x4 are the unsigned instructions. Comparisons give an
// M128 of all-ones and all-zero lanes, which \`select\`, \`bitmask\` and \`all_true\`
// read. A lane (\`v.extract(2)\`) and a shuffle's lanes are constants. Each
// function is one instruction (\`of\` with constants is one v128.const). A
// file that names one of these types, or a mem's load_v128, store_v128 or
// load_splat, imports them by itself.

mod I8x16 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: I32) & => @ir/\\ <ir-i8x16-splat><ir-ident name="x"/></ir-i8x16-splat> \\/
    fn of(a: I32, b: I32, c: I32, d: I32, e: I32, f: I32, g: I32, h: I32, i: I32, j: I32, k: I32, l: I32, m: I32, n: I32, o: I32, p: I32) & => @ir/\\ <ir-lanes lanes="16"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/><ir-ident name="e"/><ir-ident name="f"/><ir-ident name="g"/><ir-ident name="h"/><ir-ident name="i"/><ir-ident name="j"/><ir-ident name="k"/><ir-ident name="l"/><ir-ident name="m"/><ir-ident name="n"/><ir-ident name="o"/><ir-ident name="p"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) I32 => @ir/\\ <ir-i8x16-extract-lane-s><ir-ident name="v"/><ir-ident name="lane"/></ir-i8x16-extract-lane-s> \\/
    fn &.replace |v| (lane: I32, x: I32) & => @ir/\\ <ir-i8x16-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i8x16-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i8x16-add><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i8x16-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-sub> \\/
    fn &:neg |a| & => @ir/\\ <ir-i8x16-neg><ir-ident name="a"/></ir-i8x16-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i8x16-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i8x16-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i8x16-shr-s><ir-ident name="v"/><ir-ident name="n"/></ir-i8x16-shr-s> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i8x16-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i8x16-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i8x16-lt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-lt-s> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i8x16-le-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-le-s> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i8x16-gt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-gt-s> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i8x16-ge-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-ge-s> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-i8x16-min-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-min-s> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-i8x16-max-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-max-s> \\/
    fn abs(v: &) & => @ir/\\ <ir-i8x16-abs><ir-ident name="v"/></ir-i8x16-abs> \\/
    fn popcnt(v: &) & => @ir/\\ <ir-i8x16-popcnt><ir-ident name="v"/></ir-i8x16-popcnt> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i8x16-bitmask><ir-ident name="m"/></ir-i8x16-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i8x16-all-true><ir-ident name="m"/></ir-i8x16-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 15: 16 constants, each 0 to 31.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="16"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // a's lanes, then b's, each saturated to the narrower lane.
    fn narrow(a: I16x8, b: I16x8) & => @ir/\\ <ir-i8x16-narrow-i16x8-s><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-narrow-i16x8-s> \\/
}

mod U8x16 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: I32) & => @ir/\\ <ir-i8x16-splat><ir-ident name="x"/></ir-i8x16-splat> \\/
    fn of(a: I32, b: I32, c: I32, d: I32, e: I32, f: I32, g: I32, h: I32, i: I32, j: I32, k: I32, l: I32, m: I32, n: I32, o: I32, p: I32) & => @ir/\\ <ir-lanes lanes="16"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/><ir-ident name="e"/><ir-ident name="f"/><ir-ident name="g"/><ir-ident name="h"/><ir-ident name="i"/><ir-ident name="j"/><ir-ident name="k"/><ir-ident name="l"/><ir-ident name="m"/><ir-ident name="n"/><ir-ident name="o"/><ir-ident name="p"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) I32 => @ir/\\ <ir-i8x16-extract-lane-u><ir-ident name="v"/><ir-ident name="lane"/></ir-i8x16-extract-lane-u> \\/
    fn &.replace |v| (lane: I32, x: I32) & => @ir/\\ <ir-i8x16-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i8x16-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i8x16-add><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i8x16-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-sub> \\/
    fn &:neg |a| & => @ir/\\ <ir-i8x16-neg><ir-ident name="a"/></ir-i8x16-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i8x16-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i8x16-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i8x16-shr-u><ir-ident name="v"/><ir-ident name="n"/></ir-i8x16-shr-u> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i8x16-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i8x16-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i8x16-lt-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-lt-u> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i8x16-le-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-le-u> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i8x16-gt-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-gt-u> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i8x16-ge-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-ge-u> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-i8x16-min-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-min-u> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-i8x16-max-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-max-u> \\/
    fn popcnt(v: &) & => @ir/\\ <ir-i8x16-popcnt><ir-ident name="v"/></ir-i8x16-popcnt> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i8x16-bitmask><ir-ident name="m"/></ir-i8x16-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i8x16-all-true><ir-ident name="m"/></ir-i8x16-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 15: 16 constants, each 0 to 31.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="16"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // a's lanes, then b's, each saturated to the narrower lane.
    fn narrow(a: I16x8, b: I16x8) & => @ir/\\ <ir-i8x16-narrow-i16x8-u><ir-ident name="a"/><ir-ident name="b"/></ir-i8x16-narrow-i16x8-u> \\/
}

mod I16x8 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: I32) & => @ir/\\ <ir-i16x8-splat><ir-ident name="x"/></ir-i16x8-splat> \\/
    fn of(a: I32, b: I32, c: I32, d: I32, e: I32, f: I32, g: I32, h: I32) & => @ir/\\ <ir-lanes lanes="8"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/><ir-ident name="e"/><ir-ident name="f"/><ir-ident name="g"/><ir-ident name="h"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) I32 => @ir/\\ <ir-i16x8-extract-lane-s><ir-ident name="v"/><ir-ident name="lane"/></ir-i16x8-extract-lane-s> \\/
    fn &.replace |v| (lane: I32, x: I32) & => @ir/\\ <ir-i16x8-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i16x8-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i16x8-add><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i16x8-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-i16x8-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-mul> \\/
    fn &:neg |a| & => @ir/\\ <ir-i16x8-neg><ir-ident name="a"/></ir-i16x8-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i16x8-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i16x8-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i16x8-shr-s><ir-ident name="v"/><ir-ident name="n"/></ir-i16x8-shr-s> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i16x8-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i16x8-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i16x8-lt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-lt-s> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i16x8-le-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-le-s> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i16x8-gt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-gt-s> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i16x8-ge-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-ge-s> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-i16x8-min-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-min-s> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-i16x8-max-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-max-s> \\/
    fn abs(v: &) & => @ir/\\ <ir-i16x8-abs><ir-ident name="v"/></ir-i16x8-abs> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i16x8-bitmask><ir-ident name="m"/></ir-i16x8-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i16x8-all-true><ir-ident name="m"/></ir-i16x8-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 7: 8 constants, each 0 to 15.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="8"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // a's lanes, then b's, each saturated to the narrower lane.
    fn narrow(a: I32x4, b: I32x4) & => @ir/\\ <ir-i16x8-narrow-i32x4-s><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-narrow-i32x4-s> \\/
    // The low or high half of v's lanes, each widened.
    fn extend_low(v: I8x16) & => @ir/\\ <ir-i16x8-extend-low-i8x16-s><ir-ident name="v"/></ir-i16x8-extend-low-i8x16-s> \\/
    fn extend_high(v: I8x16) & => @ir/\\ <ir-i16x8-extend-high-i8x16-s><ir-ident name="v"/></ir-i16x8-extend-high-i8x16-s> \\/
}

mod U16x8 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: I32) & => @ir/\\ <ir-i16x8-splat><ir-ident name="x"/></ir-i16x8-splat> \\/
    fn of(a: I32, b: I32, c: I32, d: I32, e: I32, f: I32, g: I32, h: I32) & => @ir/\\ <ir-lanes lanes="8"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/><ir-ident name="e"/><ir-ident name="f"/><ir-ident name="g"/><ir-ident name="h"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) I32 => @ir/\\ <ir-i16x8-extract-lane-u><ir-ident name="v"/><ir-ident name="lane"/></ir-i16x8-extract-lane-u> \\/
    fn &.replace |v| (lane: I32, x: I32) & => @ir/\\ <ir-i16x8-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i16x8-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i16x8-add><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i16x8-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-i16x8-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-mul> \\/
    fn &:neg |a| & => @ir/\\ <ir-i16x8-neg><ir-ident name="a"/></ir-i16x8-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i16x8-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i16x8-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i16x8-shr-u><ir-ident name="v"/><ir-ident name="n"/></ir-i16x8-shr-u> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i16x8-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i16x8-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i16x8-lt-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-lt-u> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i16x8-le-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-le-u> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i16x8-gt-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-gt-u> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i16x8-ge-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-ge-u> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-i16x8-min-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-min-u> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-i16x8-max-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-max-u> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i16x8-bitmask><ir-ident name="m"/></ir-i16x8-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i16x8-all-true><ir-ident name="m"/></ir-i16x8-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 7: 8 constants, each 0 to 15.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="8"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // a's lanes, then b's, each saturated to the narrower lane.
    fn narrow(a: I32x4, b: I32x4) & => @ir/\\ <ir-i16x8-narrow-i32x4-u><ir-ident name="a"/><ir-ident name="b"/></ir-i16x8-narrow-i32x4-u> \\/
    // The low or high half of v's lanes, each widened.
    fn extend_low(v: U8x16) & => @ir/\\ <ir-i16x8-extend-low-i8x16-u><ir-ident name="v"/></ir-i16x8-extend-low-i8x16-u> \\/
    fn extend_high(v: U8x16) & => @ir/\\ <ir-i16x8-extend-high-i8x16-u><ir-ident name="v"/></ir-i16x8-extend-high-i8x16-u> \\/
}

mod I32x4 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: I32) & => @ir/\\ <ir-i32x4-splat><ir-ident name="x"/></ir-i32x4-splat> \\/
    fn of(a: I32, b: I32, c: I32, d: I32) & => @ir/\\ <ir-lanes lanes="4"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) I32 => @ir/\\ <ir-i32x4-extract-lane><ir-ident name="v"/><ir-ident name="lane"/></ir-i32x4-extract-lane> \\/
    fn &.replace |v| (lane: I32, x: I32) & => @ir/\\ <ir-i32x4-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i32x4-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i32x4-add><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i32x4-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-i32x4-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-mul> \\/
    fn &:neg |a| & => @ir/\\ <ir-i32x4-neg><ir-ident name="a"/></ir-i32x4-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i32x4-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i32x4-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i32x4-shr-s><ir-ident name="v"/><ir-ident name="n"/></ir-i32x4-shr-s> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i32x4-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i32x4-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i32x4-lt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-lt-s> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i32x4-le-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-le-s> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i32x4-gt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-gt-s> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i32x4-ge-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-ge-s> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-i32x4-min-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-min-s> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-i32x4-max-s><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-max-s> \\/
    fn abs(v: &) & => @ir/\\ <ir-i32x4-abs><ir-ident name="v"/></ir-i32x4-abs> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i32x4-bitmask><ir-ident name="m"/></ir-i32x4-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i32x4-all-true><ir-ident name="m"/></ir-i32x4-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 3: 4 constants, each 0 to 7.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="4"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // The low or high half of v's lanes, each widened.
    fn extend_low(v: I16x8) & => @ir/\\ <ir-i32x4-extend-low-i16x8-s><ir-ident name="v"/></ir-i32x4-extend-low-i16x8-s> \\/
    fn extend_high(v: I16x8) & => @ir/\\ <ir-i32x4-extend-high-i16x8-s><ir-ident name="v"/></ir-i32x4-extend-high-i16x8-s> \\/
}

mod U32x4 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: U32) & => @ir/\\ <ir-i32x4-splat><ir-ident name="x"/></ir-i32x4-splat> \\/
    fn of(a: U32, b: U32, c: U32, d: U32) & => @ir/\\ <ir-lanes lanes="4"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) U32 => @ir/\\ <ir-i32x4-extract-lane><ir-ident name="v"/><ir-ident name="lane"/></ir-i32x4-extract-lane> \\/
    fn &.replace |v| (lane: I32, x: U32) & => @ir/\\ <ir-i32x4-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i32x4-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i32x4-add><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i32x4-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-i32x4-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-mul> \\/
    fn &:neg |a| & => @ir/\\ <ir-i32x4-neg><ir-ident name="a"/></ir-i32x4-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i32x4-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i32x4-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i32x4-shr-u><ir-ident name="v"/><ir-ident name="n"/></ir-i32x4-shr-u> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i32x4-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i32x4-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i32x4-lt-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-lt-u> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i32x4-le-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-le-u> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i32x4-gt-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-gt-u> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i32x4-ge-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-ge-u> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-i32x4-min-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-min-u> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-i32x4-max-u><ir-ident name="a"/><ir-ident name="b"/></ir-i32x4-max-u> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i32x4-bitmask><ir-ident name="m"/></ir-i32x4-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i32x4-all-true><ir-ident name="m"/></ir-i32x4-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 3: 4 constants, each 0 to 7.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="4"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // The low or high half of v's lanes, each widened.
    fn extend_low(v: U16x8) & => @ir/\\ <ir-i32x4-extend-low-i16x8-u><ir-ident name="v"/></ir-i32x4-extend-low-i16x8-u> \\/
    fn extend_high(v: U16x8) & => @ir/\\ <ir-i32x4-extend-high-i16x8-u><ir-ident name="v"/></ir-i32x4-extend-high-i16x8-u> \\/
}

mod I64x2 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: I64) & => @ir/\\ <ir-i64x2-splat><ir-ident name="x"/></ir-i64x2-splat> \\/
    fn of(a: I64, b: I64) & => @ir/\\ <ir-lanes lanes="2"><ir-ident name="a"/><ir-ident name="b"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) I64 => @ir/\\ <ir-i64x2-extract-lane><ir-ident name="v"/><ir-ident name="lane"/></ir-i64x2-extract-lane> \\/
    fn &.replace |v| (lane: I32, x: I64) & => @ir/\\ <ir-i64x2-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-i64x2-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-i64x2-add><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-i64x2-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-i64x2-mul><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-mul> \\/
    fn &:neg |a| & => @ir/\\ <ir-i64x2-neg><ir-ident name="a"/></ir-i64x2-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/
    fn shl(v: &, n: I32) & => @ir/\\ <ir-i64x2-shl><ir-ident name="v"/><ir-ident name="n"/></ir-i64x2-shl> \\/
    fn shr(v: &, n: I32) & => @ir/\\ <ir-i64x2-shr-s><ir-ident name="v"/><ir-ident name="n"/></ir-i64x2-shr-s> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-i64x2-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-i64x2-ne><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-i64x2-lt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-lt-s> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-i64x2-le-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-le-s> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-i64x2-gt-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-gt-s> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-i64x2-ge-s><ir-ident name="a"/><ir-ident name="b"/></ir-i64x2-ge-s> \\/
    fn abs(v: &) & => @ir/\\ <ir-i64x2-abs><ir-ident name="v"/></ir-i64x2-abs> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i64x2-bitmask><ir-ident name="m"/></ir-i64x2-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i64x2-all-true><ir-ident name="m"/></ir-i64x2-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 1: 2 constants, each 0 to 3.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="2"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/

    // The low or high half of v's lanes, each widened.
    fn extend_low(v: I32x4) & => @ir/\\ <ir-i64x2-extend-low-i32x4-s><ir-ident name="v"/></ir-i64x2-extend-low-i32x4-s> \\/
    fn extend_high(v: I32x4) & => @ir/\\ <ir-i64x2-extend-high-i32x4-s><ir-ident name="v"/></ir-i64x2-extend-high-i32x4-s> \\/
}

mod F32x4 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: F32) & => @ir/\\ <ir-f32x4-splat><ir-ident name="x"/></ir-f32x4-splat> \\/
    fn of(a: F32, b: F32, c: F32, d: F32) & => @ir/\\ <ir-lanes lanes="4"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="c"/><ir-ident name="d"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) F32 => @ir/\\ <ir-f32x4-extract-lane><ir-ident name="v"/><ir-ident name="lane"/></ir-f32x4-extract-lane> \\/
    fn &.replace |v| (lane: I32, x: F32) & => @ir/\\ <ir-f32x4-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-f32x4-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-f32x4-add><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-f32x4-sub><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-f32x4-mul><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-mul> \\/
    fn &:div |a, b| & => @ir/\\ <ir-f32x4-div><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-div> \\/
    fn &:neg |a| & => @ir/\\ <ir-f32x4-neg><ir-ident name="a"/></ir-f32x4-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-f32x4-eq><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-f32x4-ne><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-f32x4-lt><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-lt> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-f32x4-le><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-le> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-f32x4-gt><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-gt> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-f32x4-ge><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-ge> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-f32x4-min><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-min> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-f32x4-max><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-max> \\/
    // pmin/pmax: b < a ? b : a and a < b ? b : a, one instruction each (min/max propagate NaN).
    fn pmin(a: &, b: &) & => @ir/\\ <ir-f32x4-pmin><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-pmin> \\/
    fn pmax(a: &, b: &) & => @ir/\\ <ir-f32x4-pmax><ir-ident name="a"/><ir-ident name="b"/></ir-f32x4-pmax> \\/
    fn sqrt(v: &) & => @ir/\\ <ir-f32x4-sqrt><ir-ident name="v"/></ir-f32x4-sqrt> \\/
    fn abs(v: &) & => @ir/\\ <ir-f32x4-abs><ir-ident name="v"/></ir-f32x4-abs> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i32x4-bitmask><ir-ident name="m"/></ir-i32x4-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i32x4-all-true><ir-ident name="m"/></ir-i32x4-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 3: 4 constants, each 0 to 7.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="4"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/
}

mod F64x2 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn splat(x: F64) & => @ir/\\ <ir-f64x2-splat><ir-ident name="x"/></ir-f64x2-splat> \\/
    fn of(a: F64, b: F64) & => @ir/\\ <ir-lanes lanes="2"><ir-ident name="a"/><ir-ident name="b"/></ir-lanes> \\/
    fn &.extract |v| (lane: I32) F64 => @ir/\\ <ir-f64x2-extract-lane><ir-ident name="v"/><ir-ident name="lane"/></ir-f64x2-extract-lane> \\/
    fn &.replace |v| (lane: I32, x: F64) & => @ir/\\ <ir-f64x2-replace-lane><ir-ident name="v"/><ir-ident name="lane"/><ir-ident name="x"/></ir-f64x2-replace-lane> \\/
    fn &.bits |v| () V128 => @ir/\\ <ir-ident name="v"/> \\/
    fn from_bits(v: V128) & => @ir/\\ <ir-ident name="v"/> \\/

    fn &:add |a, b| & => @ir/\\ <ir-f64x2-add><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-add> \\/
    fn &:sub |a, b| & => @ir/\\ <ir-f64x2-sub><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-sub> \\/
    fn &:mul |a, b| & => @ir/\\ <ir-f64x2-mul><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-mul> \\/
    fn &:div |a, b| & => @ir/\\ <ir-f64x2-div><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-div> \\/
    fn &:neg |a| & => @ir/\\ <ir-f64x2-neg><ir-ident name="a"/></ir-f64x2-neg> \\/
    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/
    fn &:bor |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/

    fn eq(a: &, b: &) M128 => @ir/\\ <ir-f64x2-eq><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-eq> \\/
    fn ne(a: &, b: &) M128 => @ir/\\ <ir-f64x2-ne><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-ne> \\/
    fn lt(a: &, b: &) M128 => @ir/\\ <ir-f64x2-lt><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-lt> \\/
    fn le(a: &, b: &) M128 => @ir/\\ <ir-f64x2-le><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-le> \\/
    fn gt(a: &, b: &) M128 => @ir/\\ <ir-f64x2-gt><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-gt> \\/
    fn ge(a: &, b: &) M128 => @ir/\\ <ir-f64x2-ge><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-ge> \\/
    fn min(a: &, b: &) & => @ir/\\ <ir-f64x2-min><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-min> \\/
    fn max(a: &, b: &) & => @ir/\\ <ir-f64x2-max><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-max> \\/
    // pmin/pmax: b < a ? b : a and a < b ? b : a, one instruction each (min/max propagate NaN).
    fn pmin(a: &, b: &) & => @ir/\\ <ir-f64x2-pmin><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-pmin> \\/
    fn pmax(a: &, b: &) & => @ir/\\ <ir-f64x2-pmax><ir-ident name="a"/><ir-ident name="b"/></ir-f64x2-pmax> \\/
    fn sqrt(v: &) & => @ir/\\ <ir-f64x2-sqrt><ir-ident name="v"/></ir-f64x2-sqrt> \\/
    fn abs(v: &) & => @ir/\\ <ir-f64x2-abs><ir-ident name="v"/></ir-f64x2-abs> \\/
    fn bitmask(m: M128) I32 => @ir/\\ <ir-i64x2-bitmask><ir-ident name="m"/></ir-i64x2-bitmask> \\/
    fn all_true(m: M128) Bool => @ir/\\ <ir-i64x2-all-true><ir-ident name="m"/></ir-i64x2-all-true> \\/
    // Each lane from a where m is all-ones, from b where it is zero.
    fn select(m: M128, a: &, b: &) & => @ir/\\ <ir-v128-bitselect><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="m"/></ir-v128-bitselect> \\/

    // Byte k of the result is byte idx[k] of v (0 when idx[k] > 15).
    fn &.swizzle |v| (idx: U8x16) & => @ir/\\ <ir-i8x16-swizzle><ir-ident name="v"/><ir-ident name="idx"/></ir-i8x16-swizzle> \\/
    // Lane k is lane lanes[k] of a, or of b past 1: 2 constants, each 0 to 3.
    fn shuffle(a: &, b: &, lanes: Array[I32]) & => @ir/\\ <ir-shuffle lanes="2"><ir-ident name="a"/><ir-ident name="b"/><ir-ident name="lanes"/></ir-shuffle> \\/
}
`.replaceAll("@@IR_WASM@@",w)],["std:Spatial",`using Buffer from std:Buffer

// Static priority search tree: minimum y at each node, balanced x partitions.
// Coordinates are copied at construction. Query results are caller-supplied IDs.
mod Spatial {
    struct Point:
        | x: F64
        | y: F64
        | id: I32

    // Keep squared distances finite, including the difference of two coordinates.
    fn check_coordinate(value: F64) Void {
        if value != value or F64.abs(value) > 1.0e150 { fatal }
    }

    fn point(x: F64, y: F64, id: I32) Point {
        return Point { x: x, y: y, id: id }
    }

    struct Node:
        | point: Point
        | left: ?Node
        | right: ?Node
        | min_x: F64
        | max_x: F64
        | min_y: F64
        | max_y: F64

    struct &:
        | root: ?Node

    fn build(points: Array[Point]) ?Node {
        if points.len() == 0 { return null }
        let best = 0
        let max_y = points[0].y
        let i = 1
        while (i < points.len()) {
            if points[i].y < points[best].y { best = i }
            if points[i].y > max_y { max_y = points[i].y }
            i += 1
        }
        let rest = points filter |point, index| {
            index.i64().i32() != best
        } collect(Point)
        let mid = rest.len() / 2
        return Node {
            point: points[best],
            left: build(rest.slice(0, mid)),
            right: build(rest.slice(mid, rest.len())),
            min_x: points[0].x,
            max_x: points[points.len() - 1].x,
            min_y: points[best].y,
            max_y: max_y
        }
    }

    fn &.new(points: Array[Point]) & {
        let copied = points map |point| {
            check_coordinate(point.x)
            check_coordinate(point.y)
            Point { x: point.x, y: point.y, id: point.id }
        } sort(Point) |a, b| {
            a.x < b.x or (a.x == b.x and a.id < b.id)
        }
        return &{ root: build(copied) }
    }

    fn rectangle(node: ?Node, min_x: F64, max_x: F64, min_y: F64, max_y: F64, out: Buffer[I32]) Void {
        promote node {
            |current| => {
                if current.max_x < min_x or current.min_x > max_x
                    or current.max_y < min_y or current.min_y > max_y { return }
                let point = current.point
                if point.x >= min_x and point.x <= max_x and point.y >= min_y and point.y <= max_y {
                    out.push(point.id)
                }
                rectangle(current.left, min_x, max_x, min_y, max_y, out)
                rectangle(current.right, min_x, max_x, min_y, max_y, out)
            },
            ~> {},
        }
    }

    fn &.within |self| (min_x: F64, max_x: F64, min_y: F64, max_y: F64) Array[I32] {
        check_coordinate(min_x)
        check_coordinate(max_x)
        check_coordinate(min_y)
        check_coordinate(max_y)
        if min_x > max_x or min_y > max_y { fatal }
        let out = Buffer[I32].new()
        rectangle(self.root, min_x, max_x, min_y, max_y, out)
        return out.finish()
    }

    // Three-sided reporting: inclusive x interval, y <= ceiling.
    fn below_node(node: ?Node, min_x: F64, max_x: F64, ceiling: F64, out: Buffer[I32]) Void {
        promote node {
            |current| => {
                if current.max_x < min_x or current.min_x > max_x or current.min_y > ceiling { return }
                if current.point.x >= min_x and current.point.x <= max_x {
                    out.push(current.point.id)
                }
                below_node(current.left, min_x, max_x, ceiling, out)
                below_node(current.right, min_x, max_x, ceiling, out)
            },
            ~> {},
        }
    }

    fn &.below |self| (min_x: F64, max_x: F64, ceiling: F64) Array[I32] {
        check_coordinate(min_x)
        check_coordinate(max_x)
        check_coordinate(ceiling)
        if min_x > max_x { fatal }
        let out = Buffer[I32].new()
        below_node(self.root, min_x, max_x, ceiling, out)
        return out.finish()
    }

    fn box_distance(node: Node, x: F64, y: F64) F64 {
        let dx = if x < node.min_x { node.min_x - x } else {
            if x > node.max_x { x - node.max_x } else { 0.0 }
        }
        let dy = if y < node.min_y { node.min_y - y } else {
            if y > node.max_y { y - node.max_y } else { 0.0 }
        }
        return dx * dx + dy * dy
    }

    fn radius_node(node: ?Node, x: F64, y: F64, squared: F64, out: Buffer[I32]) Void {
        promote node {
            |current| => {
                if box_distance(current, x, y) > squared { return }
                let dx = current.point.x - x
                let dy = current.point.y - y
                if dx * dx + dy * dy <= squared { out.push(current.point.id) }
                radius_node(current.left, x, y, squared, out)
                radius_node(current.right, x, y, squared, out)
            },
            ~> {},
        }
    }

    fn &.radius |self| (x: F64, y: F64, radius: F64) Array[I32] {
        check_coordinate(x)
        check_coordinate(y)
        check_coordinate(radius)
        if radius < 0.0 { fatal }
        let out = Buffer[I32].new()
        radius_node(self.root, x, y, radius * radius, out)
        return out.finish()
    }

    struct Nearest:
        | id: I32
        | squared: F64

    fn nearest_node(node: ?Node, x: F64, y: F64, best: Nearest) Void {
        promote node {
            |current| => {
                if box_distance(current, x, y) > best.squared { return }
                let dx = current.point.x - x
                let dy = current.point.y - y
                let squared = dx * dx + dy * dy
                if squared < best.squared or (squared == best.squared and current.point.id < best.id) {
                    best.id = current.point.id
                    best.squared = squared
                }
                nearest_node(current.left, x, y, best)
                nearest_node(current.right, x, y, best)
            },
            ~> {},
        }
    }

    fn &.nearest |self| (x: F64, y: F64) ?I32 {
        check_coordinate(x)
        check_coordinate(y)
        return promote self.root {
            |root| => {
                let dx = root.point.x - x
                let dy = root.point.y - y
                let best = Nearest { id: root.point.id, squared: dx * dx + dy * dy }
                nearest_node(root, x, y, best)
                best.id
            },
            ~> null,
        }
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Str",`// std/Str.utu \u2014 Str string reference type module
// & maps to Binaryen's stringref-backed host string model.
// This is a deliberate Binaryen feature, not a core Wasm GC heap type like
// arrays or structs. Utu treats it as a first-class type because Binaryen is
// the backend and can optimize JS-style string operations directly.
// They ARE nullable: ?Str is valid.
//
// Operator overloads:
//   s1 + s2    \u2192 Str:add(s1, s2)   \u2014 concatenation
//   s1 == s2   \u2192 Str:eq(s1, s2)    \u2014 equality
//   s1 != s2   \u2192 Str:ne(s1, s2)    \u2014 inequality
//   s1 < s2 (<=, >, >=) \u2192 Str:lt(s1, s2) \u2026 \u2014 order by UTF-16 code units

mod Str {
    type & = @ir/\\ <@@IR_WASM@@ref type-repr="wasm-stringref"/> \\/

    // Concatenation via the + operator.
    fn &:add |a, b| & => @ir/\\ <ir-string-concat><ir-ident name="a"/><ir-ident name="b"/></ir-string-concat> \\/;

    // Equality \u2014 structural (content) comparison.
    fn &:eq |a, b| Bool => @ir/\\ <ir-string-eq><ir-ident name="a"/><ir-ident name="b"/></ir-string-eq> \\/;
    fn &:ne |a, b| Bool => @ir/\\ <ir-string-ne><ir-ident name="a"/><ir-ident name="b"/></ir-string-ne> \\/;

    // Order: by UTF-16 code units, as JavaScript compares strings ("B" < "a").
    fn &:lt |a, b| Bool { return compare(a, b) < 0 }
    fn &:le |a, b| Bool { return compare(a, b) <= 0 }
    fn &:gt |a, b| Bool { return compare(a, b) > 0 }
    fn &:ge |a, b| Bool { return compare(a, b) >= 0 }

    // -1, 0, or 1: a before, equal to, or after b, by UTF-16 code units.
    fn compare(a: &, b: &) I32 {
        let n = len(a)
        let m = len(b)
        let i = 0
        while (i < n and i < m) {
            let x = get(a, i)
            let y = get(b, i)
            if x != y {
                if x < y { return -1 }
                return 1
            }
            i += 1
        }
        return if n < m { -1 } else if n > m { 1 } else { 0 }
    }

    // Number of UTF-16 code units in the host string.
    fn len(s: &) I32 => @ir/\\ <ir-string-measure-utf16><ir-ident name="s"/></ir-string-measure-utf16> \\/;

    // Substring [start, end) \u2014 returns a new string. An end past the string
    // stops at its end, as in JavaScript; a negative start or an end before
    // start traps in --safe builds, as Array's slice does.
    fn slice(s: &, start: I32, end_: I32) & {
        if checks() and (start < 0 or end_ < start) { fatal }
        return slice_unchecked(s, start, end_)
    }

    // \`slice\` without the --safe check: a negative index reads as unsigned.
    fn slice_unchecked(s: &, start: I32, end_: I32) & => @ir/\\ <ir-string-slice-wtf16>
            <ir-ident name="s"/>
            <ir-ident name="start"/>
            <ir-ident name="end_"/>
        </ir-string-slice-wtf16> \\/;

    // Read one UTF-16 code unit at index i.
    fn get(s: &, i: I32) I32 => @ir/\\ <ir-string-get-wtf16><ir-ident name="s"/><ir-ident name="i"/></ir-string-get-wtf16> \\/;

    // A one-code-point string.
    fn from_code_point(code: I32) & => @ir/\\ <ir-string-from-code-point><ir-ident name="code"/></ir-string-from-code-point> \\/;

    // The first \`count\` UTF-16 code units of \`codes\`, as one string. Build
    // text in an Array[I32] and convert once, rather than concatenating.
    fn from_codes(codes: Array[I32], count: I32) & => @ir/\\ <ir-string-from-codes><ir-ident name="codes"/><ir-ident name="count"/></ir-string-from-codes> \\/;

    // Receiver/index forms mirror Array's surface while preserving the
    // existing static Str.len/slice/get entry points.
    fn &.len |self| () I32 => @ir/\\ <ir-string-measure-utf16><ir-ident name="self"/></ir-string-measure-utf16> \\/;
    fn &.is_empty |self| () Bool => self.len() == 0;
    fn &.slice |self| (start: I32, end_: I32) & { return slice(self, start, end_) }
    fn &.get |self| (i: I32) I32 => @ir/\\ <ir-string-get-wtf16><ir-ident name="self"/><ir-ident name="i"/></ir-string-get-wtf16> \\/;
    fn &.get_index |self| (i: I32) I32 => @ir/\\ <ir-string-get-wtf16><ir-ident name="self"/><ir-ident name="i"/></ir-string-get-wtf16> \\/;
    fn &.get_slice |self| (start: I32, end_: I32) & { return slice(self, start, end_) }

    // Whether the build is --safe.
    fn checks() Bool => @ir/\\ <ir-safe-checks/> \\/;

    // The string itself: what \`\${s}\` in a template string calls.
    fn &.str |self| () & => @ir/\\ <ir-ident name="self"/> \\/;

    // \u2500\u2500 Text \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
    // Each ships only when used. Offsets and lengths are in UTF-16 code
    // units, as \`len\` and \`slice\` count them.

    /// Where \`part\` first occurs at or after \`from\`, or -1.
    fn &.index_of |self| (part: &, from: I32) I32 {
        let find: fun(&, &, I32) I32 = @es/\\ (s, p, i) => s.indexOf(p, i) \\/
        return find(self, part, from)
    }

    /// Where \`part\` last occurs, or -1.
    fn &.last_index_of |self| (part: &) I32 {
        let find: fun(&, &) I32 = @es/\\ (s, p) => s.lastIndexOf(p) \\/
        return find(self, part)
    }

    /// Whether \`part\` occurs in the string.
    fn &.contains |self| (part: &) Bool { return self.index_of(part, 0) >= 0 }

    /// Whether the string begins with \`part\`.
    fn &.starts_with |self| (part: &) Bool {
        return part.len() <= self.len() and self.slice(0, part.len()) == part
    }

    /// Whether the string ends with \`part\`.
    fn &.ends_with |self| (part: &) Bool {
        return part.len() <= self.len() and self.slice(self.len() - part.len(), self.len()) == part
    }

    /// Without the white space at either end.
    fn &.trim |self| () & {
        let f: fun(&) & = @es/\\ (s) => s.trim() \\/
        return f(self)
    }

    /// Without the white space at its start.
    fn &.trim_start |self| () & {
        let f: fun(&) & = @es/\\ (s) => s.trimStart() \\/
        return f(self)
    }

    /// Without the white space at its end.
    fn &.trim_end |self| () & {
        let f: fun(&) & = @es/\\ (s) => s.trimEnd() \\/
        return f(self)
    }

    /// In upper case (\`"Stra\xDFe"\` is \`"STRASSE"\`).
    fn &.to_upper |self| () & {
        let f: fun(&) & = @es/\\ (s) => s.toUpperCase() \\/
        return f(self)
    }

    /// In lower case.
    fn &.to_lower |self| () & {
        let f: fun(&) & = @es/\\ (s) => s.toLowerCase() \\/
        return f(self)
    }

    /// The string \`count\` times over.
    fn &.repeat |self| (count: I32) & {
        let f: fun(&, I32) & = @es/\\ (s, n) => s.repeat(Math.max(0, n)) \\/
        return f(self, count)
    }

    /// Every occurrence of \`part\` replaced by \`with\`, as it is (a \`$\` in it is a \`$\`).
    fn &.replace |self| (part: &, with: &) & {
        let f: fun(&, &, &) & = @es/\\ (s, p, w) => s.replaceAll(p, () => w) \\/
        return f(self, part, with)
    }

    /// At least \`width\` long: \`fill\` repeated before it as needed (\`"7".pad_start(3, "0")\` is \`"007"\`).
    fn &.pad_start |self| (width: I32, fill: &) & {
        let f: fun(&, I32, &) & = @es/\\ (s, n, f) => s.padStart(n, f) \\/
        return f(self, width, fill)
    }

    /// At least \`width\` long: \`fill\` repeated after it as needed.
    fn &.pad_end |self| (width: I32, fill: &) & {
        let f: fun(&, I32, &) & = @es/\\ (s, n, f) => s.padEnd(n, f) \\/
        return f(self, width, fill)
    }

    /// The pieces between the occurrences of \`separator\` (\`"a,b,,c"\` is \`["a", "b", "", "c"]\`).
    /// An empty separator splits into code units.
    fn &.split |self| (separator: &) Array[Str] {
        if separator.len() == 0 {
            let units = Array[Str].new(self.len(), "")
            for (0 ..< self.len()) |i| { units[i] = self.slice(i, i + 1) }
            return units
        }
        let count = 1
        let at = self.index_of(separator, 0)
        while (at >= 0) {
            count += 1
            at = self.index_of(separator, at + separator.len())
        }
        let pieces = Array[Str].new(count, "")
        let start = 0
        for (0 ..< count) |k| {
            let end_ = self.index_of(separator, start)
            if end_ < 0 { end_ = self.len() }
            pieces[k] = self.slice(start, end_)
            start = end_ + separator.len()
        }
        return pieces
    }

    /// The \`parts\`, with the string between each two (\`", ".join(["a", "b"])\` is \`"a, b"\`).
    fn &.join |self| (parts: Array[Str]) & {
        if parts.len() == 0 { return "" }
        let out = parts[0]
        for (1 ..< parts.len()) |i| { out = out + self + parts[i] }
        return out
    }

    /// The integer the string is, or \`fallback\` when it is not one or does not
    /// fit in an I32: white space around it, then a sign (\`+\` or \`-\`) if any,
    /// then decimal digits or hexadecimal ones after \`0x\`.
    fn &.parse_i32 |self| (fallback: I32) I32 {
        let f: fun(&, I32) I32 = @es/\\ (s, d) => { const m = /^([+-]?)(0x[0-9a-f]+|\\d+)$/i.exec(s.trim()); if (!m) return d; const v = (m[1] === '-' ? -1 : 1) * Number(m[2]); return v >= -2147483648 && v <= 2147483647 ? v : d; } \\/
        return f(self, fallback)
    }

    /// The number the string is, or NaN when it is not one (\`F64.is_nan\`), as
    /// JavaScript's \`Number\` reads it after the white space around it: so
    /// also \`0x\u2026\`, \`0b\u2026\`, \`0o\u2026\`, and \`Infinity\`, but not \`inf\`.
    fn &.parse_f64 |self| () F64 {
        let f: fun(&) F64 = @es/\\ (s) => { const t = s.trim(); return t === '' ? NaN : Number(t); } \\/
        return f(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:StrMap",`//! Str keys to values of any type: \`using StrMap from std:StrMap;\`.
//!
//! \`\`\`
//! let ages = StrMap[I32].new();
//! ages.set("ada", 36);
//! ages.get("ada", 0);     // 36
//! ages.get("bob", 0);     // 0: absent
//! \`\`\`
//!
//! Open addressing over a power-of-two table, at most half full; a key's
//! hash (FNV-1a over its code units) is one call to the host, and kept.

mod StrMap[V] {
    struct &:
        | keys : Array[Str]
        | full : Array[I32]
        | hashes : Array[I32]
        | values : Array[V]
        | count : I32

    /// An empty map.
    fn &.new() & {
        return &{ keys: Array[Str].new(0, ""), full: Array[I32].new(0, 0), hashes: Array[I32].new(0, 0), values: [], count: 0 }
    }

    /// How many keys it has.
    fn &.len |self| () I32 { return self.count }

    /// Whether it has \`key\`.
    fn &.has |self| (key: Str) Bool {
        if self.count == 0 { return false }
        return self.full[self.slot(key, hash(key))] != 0
    }

    /// The value of \`key\`, or \`missing\` when it has none.
    fn &.get |self| (key: Str, missing: V) V {
        if self.count == 0 { return missing }
        let i = self.slot(key, hash(key))
        return if self.full[i] == 0 { missing } else { self.values[i] }
    }

    /// \`key\`'s value is now \`value\`.
    fn &.set |self| (key: Str, value: V) Void {
        let h = hash(key)
        let i = if self.keys.len() > 0 { self.slot(key, h) } else { -1 }
        if i < 0 or self.full[i] == 0 {
            // A new key: room for it first.
            if (self.count + 1) * 2 > self.keys.len() {
                self.grow(value)
                i = self.slot(key, h)
            }
            self.full[i] = 1
            self.keys[i] = key
            self.hashes[i] = h
            self.count += 1
        }
        self.values[i] = value
    }

    /// Removes \`key\`; whether it had one. (Its value stays referenced until
    /// another key takes its slot: a map has no empty value of V to put there.)
    fn &.remove |self| (key: Str) Bool {
        if self.count == 0 { return false }
        let mask = self.keys.len() - 1
        let i = self.slot(key, hash(key))
        if self.full[i] == 0 { return false }
        // Backward-shift deletion: later keys of the run move up, so no tombstones.
        let j = i
        while (true) {
            j = (j + 1) & mask
            if self.full[j] == 0 { break }
            let home = self.hashes[j] & mask
            // Move j's key to the hole at i unless its home lies in (i, j].
            let stays = if i <= j { home > i and home <= j } else { home > i or home <= j }
            if not stays {
                self.keys[i] = self.keys[j]
                self.hashes[i] = self.hashes[j]
                self.values[i] = self.values[j]
                i = j
            }
        }
        self.full[i] = 0
        self.keys[i] = ""
        self.count -= 1
        return true
    }

    /// Its keys, in no particular order.
    fn &.keys |self| () Array[Str] {
        let out = Array[Str].new(self.count, "")
        let k = 0
        for (0 ..< self.keys.len()) |i| {
            if self.full[i] != 0 {
                out[k] = self.keys[i]
                k += 1
            }
        }
        return out
    }

    // The slot of \`key\` (hash \`h\`), or the empty one where it would go.
    fn &.slot |self| (key: Str, h: I32) I32 {
        let mask = self.keys.len() - 1
        let i = h & mask
        while (true) {
            if self.full[i] == 0 { return i }
            if self.hashes[i] == h and self.keys[i] == key { return i }
            i = (i + 1) & mask
        }
        return i
    }

    // Twice the room (16 at first); \`fill\` fills the new values.
    fn &.grow |self| (fill: V) Void {
        let old_keys = self.keys
        let old_full = self.full
        let old_hashes = self.hashes
        let old_values = self.values
        let n = if old_keys.len() == 0 { 16 } else { old_keys.len() * 2 }
        self.keys = Array[Str].new(n, "")
        self.full = Array[I32].new(n, 0)
        self.hashes = Array[I32].new(n, 0)
        self.values = Array[V].new(n, fill)
        let mask = n - 1
        for (0 ..< old_keys.len()) |i| {
            if old_full[i] != 0 {
                let j = old_hashes[i] & mask
                while (self.full[j] != 0) { j = (j + 1) & mask }
                self.full[j] = 1
                self.keys[j] = old_keys[i]
                self.hashes[j] = old_hashes[i]
                self.values[j] = old_values[i]
            }
        }
    }

    fn hash(key: Str) I32 {
        let f: fun(Str) I32 = @es/\\ (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; } \\/
        return f(key)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:Stream",`//! \`Stream[T]\`: a JavaScript async iterable, held as an externref. An async
//! generator, a \`ReadableStream\`, a Node stream: anything with
//! \`[Symbol.asyncIterator]\`. As with \`Promise[T]\`, nothing is wrapped: a
//! stream utu returns is one JS reads with \`for await\`, and one from the host
//! is the object itself.
//!
//! \`\`\`
//! await for (stream) |value| { \u2026 }   // each value, as the stream gives it
//! \`\`\`
//!
//! That suspends at each value (JSPI), as \`await\` does. Leaving the loop
//! early, by \`break\` or \`return\`, closes the stream (its iterator's
//! \`return\`), as JS's \`for await\` does. A stream is read once: reading it
//! again gives nothing.
//!
//! A host value that is async iterable becomes a stream with \`from_js\`, which
//! names the type of its values: \`Stream[Str].from_js(lines)\`. Its values are
//! not checked against that type.

mod Stream[T1] {
    type & = @ir/\\ <@@IR_WASM@@ref type-repr="wasm-externref"/> \\/

    // \u2500\u2500 Making streams \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

    /// An async iterable host value (not an array: see @of), as a stream of T1.
    fn from_js(iterable: Externref) & {
        let adopt: fun(Externref) & = @es/\\ (s) => s \\/
        return adopt(iterable)
    }

    /// The values of an array, in order.
    fn of(values: Array[T1]) & {
        let make: fun(I32, cl(I32) T1) & = @es/\\ (n, at) => (async function* () { for (let i = 0; i < n; i++) yield at(i); })() \\/
        return make(values.len(), cl(i) { return values[i] })
    }

    /// \`count\` values, each \`make(i)\` for i from 0, made as they are read.
    fn generate(count: I32, make: cl(I32) T1) & {
        let gen: fun(I32, cl(I32) T1) & = @es/\\ (n, at) => (async function* () { for (let i = 0; i < n; i++) yield at(i); })() \\/
        return gen(count, make)
    }

    // \u2500\u2500 Transforming \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
    // Each is a new stream that reads this one as it is read.

    /// The first \`n\` values.
    fn &.take |self| (n: I32) & {
        let f: fun(&, I32) & = @es/\\ (s, n) => (async function* () { if (n <= 0) return; let i = 0; for await (const v of s) { yield v; if (++i >= n) return; } })() \\/
        return f(self, n)
    }

    /// All but the first \`n\` values.
    fn &.skip |self| (n: I32) & {
        let f: fun(&, I32) & = @es/\\ (s, n) => (async function* () { let i = 0; for await (const v of s) if (i++ >= n) yield v; })() \\/
        return f(self, n)
    }

    /// The values \`keep\` is true of.
    fn &.filter |self| (keep: cl(T1) Bool) & {
        let f: fun(&, cl(T1) Bool) & = @es/\\ (s, keep) => (async function* () { for await (const v of s) if (keep(v)) yield v; })() \\/
        return f(self, keep)
    }

    /// Each value, changed by \`f\` (to a value of the same type).
    fn &.map |self| (f: cl(T1) T1) & {
        let m: fun(&, cl(T1) T1) & = @es/\\ (s, f) => (async function* () { for await (const v of s) yield f(v); })() \\/
        return m(self, f)
    }

    /// This stream's values, then \`other\`'s.
    fn &.chain |self| (other: &) & {
        let f: fun(&, &) & = @es/\\ (a, b) => (async function* () { yield* a; yield* b; })() \\/
        return f(self, other)
    }

    // \u2500\u2500 What \`await for\` calls \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
    // \`await for (s) |v| { body }\` is
    //
    //   let it = s.iterator(); defer s.close(it);
    //   while (true) { let r = await s.next(it); if s.done(r) { break; }; let v = s.value(r); body };
    //
    // Any type with these methods is read the same way.

    fn &.iterator |self| () Externref {
        let f: fun(&) Externref = @es/\\ (s) => s[Symbol.asyncIterator]() \\/
        return f(self)
    }

    fn &.next |self| (iterator: Externref) Promise[Externref] {
        let f: fun(Externref) Promise[Externref] = @es/\\ (it) => it.next() \\/
        return f(iterator)
    }

    fn &.done |self| (result: Externref) Bool {
        let f: fun(Externref) Bool = @es/\\ (r) => r.done === true \\/
        return f(result)
    }

    fn &.value |self| (result: Externref) T1 {
        let f: fun(Externref) T1 = @es/\\ (r) => r.value \\/
        return f(result)
    }

    /// Settles once the stream has finished closing (its \`finally\` blocks run).
    fn &.close |self| (iterator: Externref) Void {
        let f: fun(Externref) Promise[Externref] = @es/\\ (it) => Promise.resolve(it.return?.()) \\/
        await f(iterator)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:U32",`// std/U32.utu \u2014 U32 scalar type module
mod U32 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i32"/> \\/

    fn &:add  |a, b| & => @ir/\\ <ir-u32-add><ir-ident name="a"/><ir-ident name="b"/></ir-u32-add> \\/;
    fn &:sub  |a, b| & => @ir/\\ <ir-u32-sub><ir-ident name="a"/><ir-ident name="b"/></ir-u32-sub> \\/;
    fn &:mul  |a, b| & => @ir/\\ <ir-u32-mul><ir-ident name="a"/><ir-ident name="b"/></ir-u32-mul> \\/;
    fn &:div  |a, b| & => @ir/\\ <ir-u32-div-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-div-u> \\/;
    fn &:rem  |a, b| & => @ir/\\ <ir-u32-rem-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-rem-u> \\/;
    fn &:band |a, b| & => @ir/\\ <ir-u32-and><ir-ident name="a"/><ir-ident name="b"/></ir-u32-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-u32-or><ir-ident name="a"/><ir-ident name="b"/></ir-u32-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-u32-xor><ir-ident name="a"/><ir-ident name="b"/></ir-u32-xor> \\/;
    fn &:shl  |a, b| & => @ir/\\ <ir-u32-shl><ir-ident name="a"/><ir-ident name="b"/></ir-u32-shl> \\/;
    fn &:shr  |a, b| & => @ir/\\ <ir-u32-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-shr-u> \\/;
    fn &:ushr |a, b| & => @ir/\\ <ir-u32-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-shr-u> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-u32-eq><ir-ident name="a"/><ir-ident name="b"/></ir-u32-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-u32-ne><ir-ident name="a"/><ir-ident name="b"/></ir-u32-ne> \\/;
    fn &:lt   |a, b| Bool => @ir/\\ <ir-u32-lt-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-lt-u> \\/;
    fn &:le   |a, b| Bool => @ir/\\ <ir-u32-le-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-le-u> \\/;
    fn &:gt   |a, b| Bool => @ir/\\ <ir-u32-gt-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-gt-u> \\/;
    fn &:ge   |a, b| Bool => @ir/\\ <ir-u32-ge-u><ir-ident name="a"/><ir-ident name="b"/></ir-u32-ge-u> \\/;
    // wasm has no U32.neg / U32.not; express them with real ops.
    //   neg a  = 0 - a   (well-defined mod 2^32)
    //   bnot a = a xor 0xFFFFFFFF
    fn &:neg  |a| & => @ir/\\ <ir-u32-sub><ir-lit kind="int" type-name="U32" value="0"/><ir-ident name="a"/></ir-u32-sub> \\/;
    fn &:bnot |a| & => @ir/\\ <ir-u32-xor><ir-ident name="a"/><ir-lit kind="int" type-name="I32" value="-1"/></ir-u32-xor> \\/;
    // The lesser and the greater of two (unsigned order).
    fn min(p: &, q: &) & { return if p < q { p } else { q } }
    fn max(p: &, q: &) & { return if q < p { p } else { q } }
    // Leading zeros, trailing zeros, and one bits: each as a U32.
    fn clz(x: &) & => @ir/\\ <ir-i32-clz><ir-ident name="x"/></ir-i32-clz> \\/;
    fn ctz(x: &) & => @ir/\\ <ir-i32-ctz><ir-ident name="x"/></ir-i32-ctz> \\/;
    fn popcnt(x: &) & => @ir/\\ <ir-i32-popcnt><ir-ident name="x"/></ir-i32-popcnt> \\/;

    // Conversions are one wasm instruction each. Float \u2192 int saturates (NaN \u2192 0), like Rust \`as\`.
    // Itself: so \`x.u32()\` reads one way for every number type (a generic body).
    fn &.u32 |self| () & => @ir/\\ <ir-ident name="self"/> \\/;
    fn &.i32 |self| () I32 => @ir/\\ <ir-i32-or><ir-ident name="self"/><ir-lit kind="int" type-name="I32" value="0"/></ir-i32-or> \\/;
    fn &.i64 |self| () I64 => @ir/\\ <ir-i64-extend-u><ir-ident name="self"/></ir-i64-extend-u> \\/;
    fn &.u64 |self| () U64 => @ir/\\ <ir-u64-extend-u><ir-ident name="self"/></ir-u64-extend-u> \\/;
    fn &.f32 |self| () F32 => @ir/\\ <ir-f32-convert-u-i32><ir-ident name="self"/></ir-f32-convert-u-i32> \\/;
    fn &.f64 |self| () F64 => @ir/\\ <ir-f64-convert-u-i32><ir-ident name="self"/></ir-f64-convert-u-i32> \\/;

    // Decimal text, as JavaScript's String() spells it. Ships only when used.
    fn &.str |self| () Str {
        let format: fun(U32) Str = @es/\\ (v) => String(v >>> 0) \\/
        return format(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:U64",`// std/U64.utu \u2014 U64 scalar type module
mod U64 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-i64"/> \\/

    fn &:add  |a, b| & => @ir/\\ <ir-u64-add><ir-ident name="a"/><ir-ident name="b"/></ir-u64-add> \\/;
    fn &:sub  |a, b| & => @ir/\\ <ir-u64-sub><ir-ident name="a"/><ir-ident name="b"/></ir-u64-sub> \\/;
    fn &:mul  |a, b| & => @ir/\\ <ir-u64-mul><ir-ident name="a"/><ir-ident name="b"/></ir-u64-mul> \\/;
    fn &:div  |a, b| & => @ir/\\ <ir-u64-div-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-div-u> \\/;
    fn &:rem  |a, b| & => @ir/\\ <ir-u64-rem-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-rem-u> \\/;
    fn &:band |a, b| & => @ir/\\ <ir-u64-and><ir-ident name="a"/><ir-ident name="b"/></ir-u64-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-u64-or><ir-ident name="a"/><ir-ident name="b"/></ir-u64-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-u64-xor><ir-ident name="a"/><ir-ident name="b"/></ir-u64-xor> \\/;
    fn &:shl  |a, b| & => @ir/\\ <ir-u64-shl><ir-ident name="a"/><ir-ident name="b"/></ir-u64-shl> \\/;
    fn &:shr  |a, b| & => @ir/\\ <ir-u64-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-shr-u> \\/;
    fn &:ushr |a, b| & => @ir/\\ <ir-u64-shr-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-shr-u> \\/;
    fn &:eq   |a, b| Bool => @ir/\\ <ir-u64-eq><ir-ident name="a"/><ir-ident name="b"/></ir-u64-eq> \\/;
    fn &:ne   |a, b| Bool => @ir/\\ <ir-u64-ne><ir-ident name="a"/><ir-ident name="b"/></ir-u64-ne> \\/;
    fn &:lt   |a, b| Bool => @ir/\\ <ir-u64-lt-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-lt-u> \\/;
    fn &:le   |a, b| Bool => @ir/\\ <ir-u64-le-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-le-u> \\/;
    fn &:gt   |a, b| Bool => @ir/\\ <ir-u64-gt-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-gt-u> \\/;
    fn &:ge   |a, b| Bool => @ir/\\ <ir-u64-ge-u><ir-ident name="a"/><ir-ident name="b"/></ir-u64-ge-u> \\/;
    // wasm has no U64.neg / U64.not; express them with real ops.
    //   neg a  = 0 - a   (well-defined mod 2^64)
    //   bnot a = a xor 0xFFFFFFFFFFFFFFFF
    fn &:neg  |a| & => @ir/\\ <ir-u64-sub><ir-lit kind="int" type-name="U64" value="0"/><ir-ident name="a"/></ir-u64-sub> \\/;
    fn &:bnot |a| & => @ir/\\ <ir-u64-xor><ir-ident name="a"/><ir-lit kind="int" type-name="I64" value="-1"/></ir-u64-xor> \\/;
    // The lesser and the greater of two (unsigned order).
    fn min(p: &, q: &) & { return if p < q { p } else { q } }
    fn max(p: &, q: &) & { return if q < p { p } else { q } }
    // Leading zeros, trailing zeros, and one bits: each as a U64.
    fn clz(x: &) & => @ir/\\ <ir-i64-clz><ir-ident name="x"/></ir-i64-clz> \\/;
    fn ctz(x: &) & => @ir/\\ <ir-i64-ctz><ir-ident name="x"/></ir-i64-ctz> \\/;
    fn popcnt(x: &) & => @ir/\\ <ir-i64-popcnt><ir-ident name="x"/></ir-i64-popcnt> \\/;

    // Conversions are one wasm instruction each. Float \u2192 int saturates (NaN \u2192 0), like Rust \`as\`.
    // Itself: so \`x.u64()\` reads one way for every number type (a generic body).
    fn &.u64 |self| () & => @ir/\\ <ir-ident name="self"/> \\/;
    fn &.u32 |self| () U32 => @ir/\\ <ir-u32-wrap><ir-ident name="self"/></ir-u32-wrap> \\/;
    fn &.i32 |self| () I32 => @ir/\\ <ir-i32-wrap><ir-ident name="self"/></ir-i32-wrap> \\/;
    fn &.i64 |self| () I64 => @ir/\\ <ir-i64-or><ir-ident name="self"/><ir-lit kind="int" type-name="I64" value="0"/></ir-i64-or> \\/;
    fn &.f32 |self| () F32 => @ir/\\ <ir-f32-convert-u-i64><ir-ident name="self"/></ir-f32-convert-u-i64> \\/;
    fn &.f64 |self| () F64 => @ir/\\ <ir-f64-convert-u-i64><ir-ident name="self"/></ir-f64-convert-u-i64> \\/;

    // Decimal text, as JavaScript's String() spells it. Ships only when used.
    fn &.str |self| () Str {
        let format: fun(U64) Str = @es/\\ (v) => String(BigInt.asUintN(64, v)) \\/
        return format(self)
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:V128",`// std/V128.utu \u2014 V128 SIMD vector type module
// & is the WebAssembly 128-bit SIMD vector type.
// Interpreted as different lane types depending on the operation:
//   i8x16, i16x8, i32x4, i64x2, f32x4, f64x2
//
// Operator overloads are intentionally not defined here \u2014 SIMD arithmetic
// requires knowing the lane interpretation (e.g. i32x4:add vs f32x4:add).
// The lane types of std/Simd.utu (I32x4, F32x4, \u2026) have them; \`v.bits()\`
// and \`I32x4.from_bits(v)\` go between. The bitwise ops below are
// lane-interpretation-independent.

mod V128 {
    type & = @ir/\\ <@@IR_WASM@@scalar type-repr="wasm-v128"/> \\/

    fn zero() & => @ir/\\ <ir-v128-const data-type-name="V128" bytes="0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0"/> \\/;
    fn ones() & => @ir/\\ <ir-v128-const data-type-name="V128" bytes="255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255"/> \\/;

    fn &:band |a, b| & => @ir/\\ <ir-v128-and><ir-ident name="a"/><ir-ident name="b"/></ir-v128-and> \\/;
    fn &:bor  |a, b| & => @ir/\\ <ir-v128-or><ir-ident name="a"/><ir-ident name="b"/></ir-v128-or> \\/;
    fn &:bxor |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/;
    fn &:bnot |a| & => @ir/\\ <ir-v128-not><ir-ident name="a"/></ir-v128-not> \\/;
    fn &:eq   |a, b| & => @ir/\\ <ir-v128-not><ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor></ir-v128-not> \\/;
    fn &:ne   |a, b| & => @ir/\\ <ir-v128-xor><ir-ident name="a"/><ir-ident name="b"/></ir-v128-xor> \\/;

    fn andnot(a: V128, b: V128) V128 => @ir/\\ <ir-v128-andnot><ir-ident name="a"/><ir-ident name="b"/></ir-v128-andnot> \\/;
    fn bitselect(a: V128, b: V128, mask: V128) V128 => @ir/\\ <ir-v128-bitselect>
            <ir-ident name="a"/>
            <ir-ident name="b"/>
            <ir-ident name="mask"/>
        </ir-v128-bitselect> \\/;
    fn any_true(a: V128) Bool => @ir/\\ <ir-v128-any-true><ir-ident name="a"/></ir-v128-any-true> \\/;
}
`.replaceAll("@@IR_WASM@@",w)],["std:console",'//! The host\'s console: `using console from std:console;`, then\n//! `console.log("hello")`, `console.log(42)`, `console.log(p)`: any value\n//! with a `str()` (a Str is itself), written as its str. Nothing out; each\n//! function ships only when used.\n\nmod console {\n    let host_log: fun(Str) Void = @es/\\ (s) => console.log(s) \\/\n    let host_warn: fun(Str) Void = @es/\\ (s) => console.warn(s) \\/\n    let host_error: fun(Str) Void = @es/\\ (s) => console.error(s) \\/\n\n    /// A line on standard output (`console.log`): `x.str()`.\n    fn log(x: $T) Void { host_log(x.str()) }\n\n    /// A line on standard error, as a warning (`console.warn`): `x.str()`.\n    fn warn(x: $T) Void { host_warn(x.str()) }\n\n    /// A line on standard error (`console.error`): `x.str()`.\n    fn error(x: $T) Void { host_error(x.str()) }\n}\n'.replaceAll("@@IR_WASM@@",w)],["std:time",`//! Clocks: \`using time from std:time;\`, then \`time.now()\`. Each function ships only when used.

mod time {
    /// Milliseconds since an arbitrary start, with sub-millisecond precision
    /// where the host has it (\`performance.now\`): for measuring.
    fn now() F64 {
        let f: fun() F64 = @es/\\ () => performance.now() \\/
        return f()
    }

    /// Milliseconds since 1970-01-01 UTC (\`Date.now\`): for dates.
    fn epoch_ms() F64 {
        let f: fun() F64 = @es/\\ () => Date.now() \\/
        return f()
    }
}
`.replaceAll("@@IR_WASM@@",w)],["std:wutu",`// Generated from src/runtime/wutu.js by the build. No runtime ships unless used.
mod Component {
    proto &:
        | render() Externref
}

mod wutu {
    fn init() Void {
        let install: fun() Void = @es/\\ () => { globalThis.__utuWutu ??= (function createWutuRuntime() {
  // A DocumentFragment is the public transport; its anchors retain the live range
  // after the browser consumes its children. Single-element templates need neither.
  const fragments = new WeakMap();
  const ranges = new WeakMap();
  function rangeNodes(range, inclusive = true) {
    // Deferred removals are still in the DOM until the enclosing render ends.
    // A returned fragment contains only this render's wanted nodes.
    if (range.pending) return inclusive ? [range.start, ...range.pending, range.end] : range.pending;
    const nodes = [];
    for (let node = inclusive ? range.start : range.start.nextSibling; node; node = node.nextSibling) {
      if (node === range.end) { if (inclusive) nodes.push(node); break; }
      nodes.push(node);
    }
    return nodes;
  }
  function connected(value) {
    if (Array.isArray(value)) return value.every(connected);
    const range = fragments.get(value);
    return range ? range.start.isConnected && range.end.isConnected : !!value?.isConnected;
  }
  function descendants(root) {
    const range = fragments.get(root);
    if (!range) return root?.querySelectorAll?.('[data-wutu]') ?? [];
    return rangeNodes(range, false).flatMap(node => node.nodeType === 1
      ? [node, ...node.querySelectorAll('[data-wutu]')] : []);
  }
  function fragment() {
    const parent = frames.at(-1);
    let from = 0, global = false, explicit = false;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].global) { from = i; global = keys[i].depth === frames.length; }
      if (keys[i].explicit) explicit = keys[i].depth === frames.length;
    }
    const key = parent ? keys.slice(from).map(k => \`\${k.explicit ? 'k' : 'c'}\${k.value.length}:\${k.value}\`).join(':') : active?.scope ?? '';
    const identity = \`wutu:\${run.h}:\${encodeURIComponent(key)}\`;
    claimIdentity(parent, identity, global, explicit);
    // Index sibling boundaries once, so a list of fragments reconciles linearly.
    const index = nodes => {
      const result = new Map();
      for (const node of nodes) if (node.nodeType === 8 && node.data.startsWith('wutu:')) {
        let queue = result.get(node.data);
        if (!queue) result.set(node.data, queue = { nodes: [], index: 0 });
        queue.nodes.push(node);
      }
      return result;
    };
    const take = map => {
      const queue = map.get(identity);
      while (queue && queue.index < queue.nodes.length) {
        const node = queue.nodes[queue.index++];
        if (!parent?.used.has(node) && !loose?.used.has(node)) return node;
      }
    };
    let start = parent && take(parent.ranges ??= index(parent.old));
    if (!start && !parent) start = fragments.get(active?.root)?.start;
    if (!start) {
      const outer = frames[0]?.node;
      if (!loose || loose.root !== outer) loose = { root: outer, index: null, used: new Set() };
      if (!loose.comments) {
        const comments = [];
        const scan = node => {
          if (node.nodeType === 8 && (parent || !ranges.has(node))) comments.push(node);
          for (const child of node.childNodes ?? []) scan(child);
        };
        const outerRange = fragments.get(outer);
        if (outerRange) for (const node of rangeNodes(outerRange, false)) scan(node);
        else scan(outer ?? document);
        loose.comments = index(comments);
      }
      start = take(loose.comments);
    }
    let range = start && ranges.get(start);
    if (!range && start) {
      let end = start.nextSibling;
      while (end && !(end.nodeType === 8 && end.data === '/' + identity)) end = end.nextSibling;
      if (end) range = { start, end, value: document.createDocumentFragment() };
    }
    if (!range) {
      const value = document.createDocumentFragment();
      range = { value, start: document.createComment(identity), end: document.createComment('/' + identity) };
      value.append(range.start, range.end);
    }
    fragments.set(range.value, range);
    ranges.set(range.start, range);
    if (parent) parent.used.add(range.start);
    loose?.used.add(range.start);
    run.fragment = range;
    frames.push({ node: range.value, range, old: rangeNodes(range, false), used: new Set(), wanted: [], byKey: null, keyed: null });
  }
  const metadata = new WeakMap();   // element -> { attrs, view }
  const listeners = new WeakMap();  // element -> Map(event -> record)
  const views = new Set();          // WeakRef<view> for every mounted root
  const scopes = new Map();         // island name -> WeakRef<view>
  const dirty = new Set();
  const afterRender = [];
  const mounted = new WeakSet();    // elements whose \`on mount\` has run
  let memoNode = null;              // the element memoHit() found
  /** Where a hole is: its call key and the keys around it (each length-prefixed, so none collide). */
  const here = () => keys.map(k => k.value.length + ':' + k.value).join('|');
  const identities = new WeakMap(); // element -> its identity (its data-wutu attribute)
  let frames = [], active = null, keys = [], scheduled = false, generation = 0;
  // The element (and its view) whose \`on mount\` or event handler is running: interval()'s owner outside a render.
  let owner = null;
  const timers = new Map();         // intervals no view owns
  // A component's root, claimed loose: { root, index, used } for the render under \`root\`.
  let loose = null;

  function autoSave() {
    api.autoSave?.();
  }

  // > 0 while Wutu itself calls utu (a redraw and its after-render callbacks, a
  // timer, a store's encode or apply): that call is no change from outside.
  let calling = 0, touching = false;
  function quietly(f) {
    calling++;
    try { return f(); } finally { calling--; }
  }

  function invalidate(name) {
    const view = scopes.get(name)?.deref();
    if (!view) return;
    view.dirty = true;
    schedule(view);
  }

  const NO_ATTRS = new Set();
  const selectValues = new WeakMap(); // select -> the value a render gave it

  /** A select's value (\`bind:value\`): set now, and again once its options are in place. */
  function selectValue(node, value) {
    selectValues.set(node, value);
    if (node.value !== value) node.value = value;
  }

  /** An element's identity, from its attribute the first time (a prerendered one). */
  function identityOfNode(node) {
    let identity = identities.get(node);
    if (identity === undefined) identities.set(node, identity = node.getAttribute('data-wutu'));
    return identity;
  }

  /** Make \`parent\`'s children exactly \`wanted\`, moving nodes and keeping focus. */
  function place(parent, wanted, range = null) {
    // Usually they already are.
    const children = range ? rangeNodes(range, false) : parent.childNodes;
    if (children.length === wanted.length) {
      let same = true;
      for (let i = 0; same && i < wanted.length; i++) same = children[i] === wanted[i];
      if (same) return;
    }
    const focused = document.activeElement;
    const selection = focused && 'selectionStart' in focused
      ? [focused.selectionStart, focused.selectionEnd, focused.selectionDirection]
      : null;
    const keep = new Set(wanted), end = range ? range.end : null;
    let cursor = range ? range.start.nextSibling : parent.firstChild;
    for (const node of wanted) {
      while (cursor && cursor !== end && !keep.has(cursor)) cursor = cursor.nextSibling;
      if (node === cursor) { cursor = cursor.nextSibling; continue; }
      if (parent.moveBefore && node.parentNode === parent) parent.moveBefore(node, cursor);
      else parent.insertBefore(node, cursor);
    }
    for (const node of [...children]) {
      if (keep.has(node)) continue;
      // The page's <head> (an \`html { }\` template may not write one) and Wutu's own
      // stylesheets in it are no template's to drop.
      if (node.nodeType === 1 && (node.nodeName === 'HEAD' || node.hasAttribute('data-wutu-style'))) continue;
      // During a render, removal waits: a globally keyed node may reappear elsewhere.
      if (active) active.removals.add(node);
      else { dispose(node); node.remove(); }
    }
    if (focused?.isConnected && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
      if (selection?.[0] != null) focused.setSelectionRange(...selection);
    }
  }

  function claimIdentity(parent, identity, global, explicit) {
    if (global && active) {
      if (active.globalClaims.has(identity)) throw new Error('Duplicate global Wutu key: ' + identity);
      active.globalClaims.add(identity);
    }
    if (explicit && parent) {
      parent.keyed ??= new Set();
      if (parent.keyed.has(identity)) throw new Error('Duplicate Wutu key: ' + keys.findLast(k => k.explicit).value);
      parent.keyed.add(identity);
    }
  }

  /** The previous render's element for this identity, if one can be reused. */
  function reusable(parent, identity, tag, global) {
    // Usually it is where it was last time. (Not one a component root took:
    // one call site's two cards have insides of one identity.)
    const taken = node => parent.used.has(node) || looseTaken(node);
    const at = parent?.old[parent.wanted.length];
    if (at?.nodeType === 1 && at.localName === tag && identityOfNode(at) === identity && !taken(at)) return at;
    const queue = parent && byKey(parent).get(identity);
    while (queue && queue.index < queue.nodes.length) {
      const candidate = queue.nodes[queue.index++];
      if (!taken(candidate) && candidate.localName === tag) return candidate;
    }
    return global ? globalNode(identity) : undefined;
  }

  /** A frame's previous child elements by identity (indexed when first asked). */
  function byKey(frame) {
    if (frame.byKey) return frame.byKey;
    frame.byKey = new Map();
    for (const child of frame.old) {
      if (child.nodeType !== 1) continue;
      const identity = identityOfNode(child);
      let queue = frame.byKey.get(identity);
      if (!queue) frame.byKey.set(identity, queue = { nodes: [], index: 0 });
      queue.nodes.push(child);
    }
    return frame.byKey;
  }

  /** The view's element of a global identity, from before this render (indexed when first asked). */
  function globalNode(identity) {
    if (!active) return undefined;
    if (!active.globalNodes) {
      active.globalNodes = new Map();
      for (const node of descendants(active.root)) active.globalNodes.set(identityOfNode(node), node);
    }
    return active.globalNodes.get(identity);
  }

  /**
   * A component's root from the last render, wherever it was placed: an
   * argument to another component lands inside it, not in the frame open
   * while it is made. (By identity, from the outermost element's subtree.)
   */
  /** This render's loose lookup, under its root. */
  function looseState() {
    const root = frames[0]?.node;
    if (loose?.root !== root) loose = { root, index: null, used: new Set() };
    return loose;
  }
  const looseTaken = node => loose?.root === frames[0]?.node && loose.used.has(node);

  function looseNode(identity, tag, parent) {
    looseState();
    // Each identity's elements in document order: one call site that makes a
    // component twice (\`pair(side("x"), side("y"))\`) takes them in turn.
    if (!loose.index) {
      loose.index = new Map();
      for (const node of descendants(loose.root)) {
        const id = identityOfNode(node);
        if (loose.index.has(id)) loose.index.get(id).push(node);
        else loose.index.set(id, [node]);
      }
    }
    // (One inside the frame it is made in first: its own card's.)
    const nodes = loose.index.get(identity) ?? [];
    const node = nodes.find(node => !loose.used.has(node) && parent?.node?.contains(node)) ?? nodes.find(node => !loose.used.has(node));
    if (!node || node.localName !== tag) return undefined;
    loose.used.add(node);
    return node;
  }

  /**
   * The element for \`site\` here: last render's, a prerendered one, or what
   * \`make()\` makes. It joins its parent's children where it is entered,
   * except a component's root (\`isLoose\`): it joins those of the frame its
   * value is put in (append()).
   */
  function claim(site, key, tag, make, isLoose) {
    const parent = frames.at(-1);
    // Identity: the site, then the keys pushed since the last global key.
    let identity = site + (key ? ':' + key : ''), global = false, explicit = false;
    if (keys.length) {
      // Keys are checked for duplicates where they are pushed: below that,
      // an identity is unique when its key is.
      let from = 0;
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].global) { from = i; global = keys[i].depth === frames.length; }
        if (keys[i].explicit) explicit = keys[i].depth === frames.length;
      }
      for (let i = from; i < keys.length; i++) {
        const k = keys[i];
        identity += \`:\${k.explicit ? 'k' : 'c'}\${k.value.length}:\${k.value}\`;
      }
    }
    claimIdentity(parent, identity, global, explicit);
    let node = reusable(parent, identity, tag, global);
    if (node && parent) looseState().used.add(node);
    if (isLoose && parent) node ??= looseNode(identity, tag, parent);
    else if (node) active?.retained.add(node);
    // A root reuses its own previous element, or adopts prerendered markup:
    // its controls, disabled until now, take input again (but a lazy
    // placeholder's, until its chunk replaces them).
    if (!parent) node = active?.root ?? document.querySelector(\`[data-wutu-root="\${site}"][data-wutu-prerender]\`);
    if (node?.hasAttribute('data-wutu-prerender')) {
      node.removeAttribute('data-wutu-prerender');
      for (const control of [node, ...node.querySelectorAll('[data-wutu-pending]')]) {
        if (!control.hasAttribute('data-wutu-pending') || control.parentNode?.closest('[data-wutu-lazy]')) continue;
        control.disabled = false;
        control.removeAttribute('data-wutu-pending');
      }
    }
    if (!node || node.localName !== tag) node = make();
    if (parent) parent.used.add(node);
    if (parent && !isLoose) { parent.wanted.push(node); parent.appended?.add(node); }
    if (identities.get(node) !== identity) {
      node.setAttribute('data-wutu', identity);
      identities.set(node, identity);
    }
    if (!parent) {
      if (node.getAttribute('data-wutu-root') !== site) node.setAttribute('data-wutu-root', site);
      if (active) active.root = node;
    }
    return node;
  }

  /**
   * Begin an element's children; \`kept\` names the attributes it has from its
   * shell, which no render sets, and \`set\` (when known) those a render may set.
   * (\`old\` is the live child list: they move only when this frame leaves.)
   */
  function open(node, kept, set) {
    // An element first seen (made, or prerendered) has had no render set its
    // attributes: those it has now that a render may set (else all but its
    // shell's) are what this render may drop. (A prerendered style or
    // property-set attribute stays: no render sets it as an attribute.)
    const meta = metadata.get(node);
    const before = meta ? null : new Set([...node.attributes].map(a => a.name)
      .filter(name => set ? set.has(name) : !name.startsWith('data-wutu') && !kept.includes(name)));
    frames.push({ node, meta, before, old: node.childNodes, used: new Set(), wanted: [], attrs: null, byKey: null, keyed: null });
    return node;
  }

  function enter(tag, svg, site, key) {
    return open(claim(site, key, tag, () =>
      svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag)), []);
  }

  // A description already parsed (a template program's): by the array itself.
  const trees = new WeakMap();
  function prototypeOfTree(tree, svg) {
    let entry = trees.get(tree);
    if (!entry) trees.set(tree, entry = prototypeOf(tree, svg));
    return entry;
  }

  function prototypeOf(tree, svg) {
    const build = ([tag, attributes, ...children], svg) => {
      svg = svg || tag === 'svg';
      const element = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
      for (const name in attributes) setAttr(element, name, attributes[name]);
      const childSvg = svg && tag !== 'foreignObject';
      for (const child of children) element.append(typeof child === 'string' ? child : build(child, childSvg));
      return element;
    };
    return [build(tree, svg), Object.keys(tree[1])];
  }

  /** Append a node (a component or slot) or text, reusing the text node in this position. */
  function append(value) {
    const frame = frames.at(-1);
    const range = fragments.get(value);
    if (range || Array.isArray(value) || value?.nodeType === 11) {
      for (const child of range ? rangeNodes(range) : Array.isArray(value) ? value : [...value.childNodes]) append(child);
      return;
    }
    if (value?.nodeType) {
      frame.appended ??= new Set(frame.wanted);
      if (!frame.appended.has(value)) { frame.appended.add(value); frame.used.add(value); frame.wanted.push(value); }
      // (Moved here from its old parent: that parent's place() must not remove it.)
      active?.retained.add(value);
      return;
    }
    const text = String(value ?? '');
    let node = frame.old[frame.wanted.length];
    if (!node || node.nodeType !== 3 || frame.used.has(node)) node = document.createTextNode(text);
    else if (node.data !== text) node.data = text;
    frame.used.add(node);
    frame.wanted.push(node);
  }

  /** Set an attribute for this render; null/false remove it, true sets it empty. */
  function attr(node, name, value) {
    (frames.at(-1).attrs ??= new Set()).add(name);
    if (value === null || value === false || !safe(node, name, value)) {
      node.removeAttribute(name);
      return;
    }
    const text = value === true ? '' : String(value);
    if (node.getAttribute(name) !== text) setAttr(node, name, text);
  }

  /** setAttribute, in its namespace for \`xlink:href\`, \`xml:lang\`, \`xmlns:xlink\`. */
  function setAttr(node, name, text) {
    const ns = { xlink: 'http://www.w3.org/1999/xlink', xml: 'http://www.w3.org/XML/1998/namespace',
      xmlns: 'http://www.w3.org/2000/xmlns/' }[name.split(':', 1)[0]];
    if (ns && name.includes(':')) node.setAttributeNS(ns, name, text);
    else node.setAttribute(name, text);
  }

  // Attributes (and their properties) a browser follows or loads as a URL.
  const URLS = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'poster', 'cite', 'data',
    'background', 'codebase', 'longdesc', 'manifest']);
  // Attributes that hold several URLs, apart at whitespace (or commas).
  const LISTS = new Set(['ping', 'srcset', 'imagesrcset']);
  /**
   * Whether a value from a render may go in attribute \`name\` (a name the
   * compiler checked: no event handler's): srcdoc (HTML) takes none; a URL
   * one takes no javascript: or vbscript: URL, and a data: URL only of an
   * image, audio or video (an SVG one only in an img or SVG image, where it
   * runs no script), or any in the href of an a or area with a download (it
   * is saved, not opened);
   * ping and srcset check each of theirs; a meta's content (a refresh's URL)
   * has none of these schemes anywhere. A URL is read as a browser reads it:
   * in any case, whitespace and control characters dropped.
   */
  function safe(node, name, value) {
    name = name.toLowerCase();
    if (name === 'srcdoc') return false;
    if (value === true) return true;
    value = String(value);
    if (URLS.has(name)) return scheme(node, name, value);
    if (LISTS.has(name)) return value.split(/[ ,]+/).every(u => scheme(node, name, u));
    return name !== 'content' || node.localName !== 'meta' || !/javascript:|vbscript:|data:/.test(bare(value));
  }

  /** value's first n characters past whitespace and controls, which it drops, in lower case. */
  function bare(value, n = 1 / 0) {
    let s = '';
    for (const c of value) if (c > ' ' && (s += c).length >= n) break;
    return s.toLowerCase();
  }

  /** Whether one URL's scheme may go in node's attribute \`name\` (see safe). */
  function scheme(node, name, value) {
    const s = bare(value, 16), tag = node.localName;
    if (/^(java|vb)script:/.test(s)) return false;
    if (!s.startsWith('data:') || name === 'href' && (tag === 'a' || tag === 'area') && node.hasAttribute('download')) return true;
    if (s.startsWith('data:image/svg')) return tag === 'img' || tag === 'image';
    return /^data:(image|audio|video)[/]/.test(s);
  }

  /** A URL property set by a render (\`.href = \u2026\`): as its attribute is, else the attribute goes. */
  function url(node, name, value) {
    if (safe(node, name, value)) node[name] = value;
    else node.removeAttribute(name.toLowerCase());
  }

  /**
   * One DOM listener per element and event; each render replaces the handlers
   * it calls, so closures always see the latest captures. Handling an event
   * saves stores and schedules the owning view, unless every handler that ran
   * was quiet (\`~event\`: it changed only DOM the template does not read).
   * \`mount\` is no DOM event: its handler runs once per element, after the
   * render that made it. A handler that awaits gives a promise: when it
   * settles, every view redraws.
   */
  function listen(node, event, handler) {
    if (event === 'mount') {
      if (mounted.has(node)) return;
      mounted.add(node);
      const view = active;
      queueMicrotask(() => {
        if (!node.isConnected) { mounted.delete(node); return; }
        const outer = owner;
        owner = [node, view];
        let result;
        try { result = handler(new Event('mount')); } finally { owner = outer; }
        autoSave();
        if (view) schedule(view);
        if (result?.then) result.then(refresh, error => { refresh(); setTimeout(() => { throw error; }); });
      });
      return;
    }
    const quiet = event[0] === '~';
    if (quiet) event = event.slice(1);
    // \`=event\`: a binding's. One on input reads back on change too, and every one as its form is submitted: autofill may fire neither.
    const bound = event[0] === '=';
    if (bound) event = event.slice(1);
    if (bound && event === 'input') listen(node, 'change', handler);
    let map = listeners.get(node);
    if (!map) listeners.set(node, map = new Map());
    let record = map.get(event);
    if (!record) {
      record = { handlers: [], generation: -1, view: active };
      map.set(event, record);
      node.addEventListener(event, e => {
        let loud = false;
        const outer = owner;
        owner = [node, record.view];
        try {
          for (const [current, isQuiet] of [...record.handlers]) {
            if (!isQuiet) loud = true;
            const result = current(e);
            if (result?.then) result.then(refresh, error => { refresh(); setTimeout(() => { throw error; }); });
          }
        } finally {
          owner = outer;
          if (loud) {
            autoSave();
            // (A checkbox or radio is checked once its click ends: the render waits, so as not to undo that.)
            const view = record.view;
            if (view && e.type === 'click' && ['checkbox', 'radio'].includes(e.target.type)) setTimeout(() => schedule(view));
            else if (view) schedule(view);
          }
        }
      });
    }
    if (record.generation !== generation) {
      record.handlers = [];
      record.generation = generation;
    }
    record.handlers.push([handler, quiet, bound]);
    record.view = active;
  }

  function leave() {
    const frame = frames.pop(), node = frame.node, attrs = frame.attrs ?? NO_ATTRS;
    // \`@unmanaged\`: its children, and attributes the template does not set, are JavaScript's.
    if (node.hasAttribute('data-wutu-unmanaged')) {
      // (Prerendered, what JavaScript drew is drawn again by its \`on mount\`.)
      if (!frame.meta) node.replaceChildren();
      metadata.set(node, { ...metadata.get(node), attrs });
      return node;
    }
    // The attributes a render set last time and not this time go.
    const meta = frame.meta;
    for (const name of meta ? meta.attrs : frame.before) if (!attrs.has(name)) node.removeAttribute(name);
    if (meta) meta.attrs = attrs;
    else metadata.set(node, { attrs });
    place(node, frame.wanted);
    const value = selectValues.get(node);
    if (value !== undefined && node.value !== value) node.value = value;
    return node;
  }

  // \u2500\u2500 Template programs \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  //
  // A template compiled to data: its structure as a program of ops (JSON),
  // run here as the module supplies its values, in order. Static ops run
  // as soon as they are reached; a hole waits for its call:
  //
  //   ["s", i, tree, svg?]   a still subtree, element i
  //   ["o", i, tree, svg?]   open element i from its shell; ["c"] closes it
  //   ["t", text]            written text
  //   ["a", name] ["m", classes] ["b", name] ["y", property]
  //                          an attribute, a class merged after the static
  //                          ones, a boolean attribute, a style value: put()
  //   ["x", p] ["w"]         a value (with a call key, from slot()), a text: put()
  //   ["v", i, event]        a listener on element i (\`~event\` quiet, \`mount\`
  //                          once): put()
  //   ["n", i]               element i, to the module: node()
  //   ["i", then, else]      an if: arm()
  //   ["f", mode, p, body]   a loop (mode 0 by index, 1 keyed, 2 globally
  //                          keyed): item() per iteration, end() after
  const programs = new Map();      // program text -> [its ops, its hash]
  const BODY_END = ['end'];
  let run = null;                  // the template running: { h, nodes, stack, loop }

  /**
   * A template begins. It is known by its program's hash (FNV-1a, base 36):
   * the same on every render and in prerendered markup. (Two templates alike
   * to the byte would share it, and could only share elements alike too.)
   */
  function begin(text) {
    let program = programs.get(text);
    if (!program) {
      let n = 2166136261;
      for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
      programs.set(text, program = [JSON.parse(text), (n >>> 0).toString(36)]);
    }
    run = { h: program[1], nodes: [], stack: [{ ops: program[0], pc: 0, kind: 'top' }], outer: run, pending: null, depth: frames.length, fragment: null };
  }

  /** The attributes the ops after an 'o' (at \`pc\`) set: its a, m and b ops (by op list, then index). */
  const settables = new WeakMap();
  function settable(ops, pc) {
    let byPc = settables.get(ops);
    if (!byPc) settables.set(ops, byPc = []);
    let names = byPc[pc];
    if (!names) {
      names = byPc[pc] = new Set();
      for (let i = pc; i < ops.length; i++) {
        const [kind, name] = ops[i];
        if (kind === 'a' || kind === 'b') names.add(name);
        else if (kind === 'm') names.add('class');
        else if (kind !== 'n' && kind !== 'y') break;
      }
    }
    return names;
  }

  /** Run static ops up to the next hole, and return it (BODY_END at a loop body's end, null at the end). */
  function advance() {
    for (;;) {
      const top = run.stack.at(-1);
      if (top.pc >= top.ops.length) {
        if (top.kind === 'arm') { run.stack.pop(); continue; }
        return top.kind === 'body' ? BODY_END : null;
      }
      const op = top.ops[top.pc++];
      switch (op[0]) {
        case 'r': fragment(); break;
        case 's': {
          const [element] = prototypeOfTree(op[2], !!op[3]);
          run.nodes[op[1]] = claim(\`v\${run.h}:\${op[1]}\`, '', element.localName, () => element.cloneNode(true), frames.length === run.depth);
          break;
        }
        case 'o': {
          const [element, names] = prototypeOfTree(op[2], !!op[3]);
          run.nodes[op[1]] = open(claim(\`v\${run.h}:\${op[1]}\`, '', element.localName, () => element.cloneNode(false), frames.length === run.depth), names, settable(top.ops, top.pc));
          break;
        }
        case 'c': leave(); break;
        case 't': append(op[1]); break;
        default: return op;
      }
    }
  }

  /** A value for the next hole. */
  function put(value) {
    if (run?.pending) {
      run.pending = null;
      append(value);
      keys.pop();
      return;
    }
    if (!run) { append(value); keys.pop(); return; }  // (from code made before programs)
    const op = advance(), node = frames.at(-1)?.node;
    switch (op[0]) {
      case 'a': attr(node, op[1], value); break;
      case 'm': attr(node, 'class', op[1] + value); break;
      case 'b': attr(node, op[1], !!value); break;
      case 'y': (frames.at(-1).attrs ??= new Set()).add('style'); node.style.setProperty(op[1], value); break;
      case 'w': append(value); break;
      case 'v': listen(run.nodes[op[1]], op[2], value); break;
      default: throw new Error('Wutu: a value where the template has ' + JSON.stringify(op?.[0]));
    }
  }

  /** Before a value that may render (a component): its call key. */
  function slot() {
    const op = advance();
    keys.push({ value: \`call:\${run.h}:\${op[1]}\`, explicit: false });
    run.pending = op;
  }

  /** An if takes its then (1) or else (0) arm; a match takes arm \`which\`. */
  function arm(which) {
    const op = advance();
    run.stack.push({ ops: op[0] === 'k' ? op[1][which] : (which ? op[1] : op[2]), pc: 0, kind: 'arm' });
  }

  /** Ends the current iteration, if any; returns the loop. */
  function iteration() {
    const op = advance();
    if (op !== BODY_END) return [op, null];
    const body = run.stack.at(-1);
    keys.pop();
    if (body.loop[1] === 0) keys.pop();
    return [body.loop, body];
  }

  /** The next iteration of a loop, known by \`key\` (its index, unkeyed). */
  function item(key) {
    const [loop, body] = iteration();
    if (body) body.pc = 0;
    else run.stack.push({ ops: loop[3], pc: 0, kind: 'body', loop });
    const value = String(key), mode = loop[1];
    if (mode === 0) {
      keys.push({ value: \`loop:\${run.h}:\${loop[2]}\`, explicit: false });
      keys.push({ value, explicit: false });
    } else {
      keys.push({ value, explicit: true, global: mode === 2, depth: frames.length });
    }
  }

  /** After a loop's last iteration. */
  function end() {
    const [, body] = iteration();
    if (body) run.stack.pop();
  }

  /** The element a node op names. */
  function node() { return run.nodes[advance()[1]]; }

  /** The template's end: its element or retained fragment range. */
  function done() {
    while (advance() !== null) { /* (only static ops remain) */ }
    let root = run.nodes[0];
    if (run.fragment) {
      const frame = frames.pop(), range = run.fragment;
      place(range.start.parentNode, frame.wanted, range);
      if (active) { range.pending = frame.wanted; (active.pendingRanges ??= new Set()).add(range); }
      root = range.value;
      if (run.depth === 0) {
        for (const node of frame.wanted) if (node.nodeType === 1) node.setAttribute('data-wutu-root', \`fragment:\${run.h}\`);
      }
    }
    run = run.outer;
    if (!run) loose = null;
    return root;
  }

  function render(view) {
    const previous = [frames, active, keys, loose, run], focused = document.activeElement;
    view.cleanupIndex = 0;
    view.cleanupCallbacks ??= [];
    view.intervalsSeen = new Set();
    view.removals = new Set();
    view.pendingRanges = null;
    view.retained = new Set();
    view.globalNodes = null;
    view.globalClaims = new Set();
    frames = [];
    active = view;
    keys = [];
    loose = null;
    generation++;
    try {
      view.root = view.render();
      // cleanup() registrations are positional: ones not repeated this render run now.
      for (const callback of view.cleanupCallbacks.splice(view.cleanupIndex)) callback();
      // So are intervals: one not started again this render stops.
      for (const [key, timer] of view.effects) if (!timer.node && !view.intervalsSeen.has(key)) { clearInterval(timer.id); view.effects.delete(key); }
      for (const node of view.removals) {
        if (view.retained.has(node)) continue;
        dispose(node);
        node.remove();
      }
      if (focused?.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true });
    } finally {
      [frames, active, keys, loose, run] = previous;
      view.globalNodes = null;
      if (view.pendingRanges) for (const range of view.pendingRanges) range.pending = null;
      view.pendingRanges = null;
      view.removals.clear();
      view.retained.clear();
    }
    return view.root;
  }

  /**
   * Render a view. Inside another render, an unnamed view simply joins its
   * parent. A named island renders once and is then reused until invalidated.
   */
  function mount(factory, scope = '') {
    if (active && !scope) return factory();
    if (scope) {
      const existing = scopes.get(scope)?.deref();
      if (existing && connected(existing.root)) {
        if (existing.dirty) { existing.dirty = false; render(existing); }
        return existing.root;
      }
    }
    const view = { render: factory, root: null, scope, dirty: false, cleanupCallbacks: [], effects: new Map() };
    const root = render(view);
    views.add(new WeakRef(view));
    if (scope) scopes.set(scope, new WeakRef(view));
    const owner = fragments.get(root)?.start ?? root;
    metadata.set(owner, { ...metadata.get(owner), view });
    return root;
  }

  // The event being dispatched when views last rendered: a later listener of
  // the same event (Wutu's hashchange, after the app's) need not render again.
  let renderedFor = null;

  function drain() {
    scheduled = false;
    const batch = [...dirty];
    dirty.clear();
    if (batch.length) renderedFor = globalThis.event ?? null;
    quietly(() => {
      for (const view of batch) {
        if (!connected(view.root)) continue;
        view.dirty = false;
        render(view);
      }
      for (const callback of afterRender.splice(0)) callback();
    });
  }

  /** Synchronously re-render every connected view. */
  function refresh() {
    for (const ref of views) {
      const view = ref.deref();
      if (!view) { views.delete(ref); continue; }
      if (connected(view.root)) dirty.add(view);
    }
    autoSave();
    drain();
  }

  /** Batch a re-render into the next microtask. */
  function schedule(view) {
    if (view) dirty.add(view);
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(drain);
  }

  /** Run cleanups for views rooted at or below \`node\`. */
  function dispose(node) {
    const view = metadata.get(node)?.view;
    if (view) {
      for (const callback of view.cleanupCallbacks.splice(0)) callback();
      for (const timer of view.effects.values()) clearInterval(timer.id);
      view.effects.clear();
      if (view.scope) scopes.delete(view.scope);
    }
    for (const child of node.childNodes ?? []) dispose(child);
  }

  // A form's bound fields are read back before its own submit handlers run.
  globalThis.document?.addEventListener('submit', e => {
    for (const field of e.target.elements ?? []) {
      for (const record of listeners.get(field)?.values() ?? []) {
        for (const [handler, , bound] of record.handlers) if (bound) { handler(e); schedule(record.view); }
      }
    }
    autoSave();
  }, true);

  // (Where there is a window: a DOM without one, in tests, has no routes.)
  // Back or Forward across a hash fires popstate, then hashchange: one render, at the hashchange.
  let lastHash = globalThis.location?.hash;
  // (An app's own hashchange listener, added first, has drawn the new route already.)
  globalThis.addEventListener?.('hashchange', () => { lastHash = globalThis.location.hash; if (!renderedFor || renderedFor !== globalThis.event) refresh(); });
  globalThis.addEventListener?.('popstate', () => { if (globalThis.location.hash === lastHash) refresh(); });

  const api = {
    enter, append, attr, url, listen, leave, mount, refresh, invalidate, selectValue, here,
    put, begin, slot, arm, item, end, node, done,
    nodes(value) {
      const range = fragments.get(value);
      return range ? rangeNodes(range) : Array.isArray(value) ? value.flatMap(api.nodes)
        : value?.nodeType === 11 ? [...value.childNodes] : [value];
    },
    storageError: '',
    notify() {
      for (const ref of views) {
        const view = ref.deref();
        if (view && connected(view.root)) schedule(view);
      }
    },
    quietly,
    /** \`wutu.redraw()\`: every view, once, after what runs now (nothing from a render). */
    redraw() {
      if (active) return;
      autoSave();
      api.notify();
    },
    /**
     * JavaScript called a utu closure (a promise's \`.then\`, a subscription's
     * callback, a listener utu added): it may have changed state, so every
     * view redraws once after it, and stores save; one whose body awaits
     * (\`promise\`), again as it settles. Not when Wutu called it (a render, a
     * handler, \`on mount\`, a timer): those redraw as they need.
     */
    touched(promise) {
      if (active || owner || calling) return;
      if (!touching) {
        touching = true;
        queueMicrotask(() => { touching = false; autoSave(); api.notify(); });
      }
      promise?.then(() => api.touched(), error => { api.touched(); setTimeout(() => { throw error; }); });
    },
    /**
     * A timer, started once per key. Started by a render, the view owns it:
     * the first render that does not start it again stops it. Started by an
     * \`on mount\` or event handler, its element does: it stops once the
     * element is gone. Either stops when the view goes.
     */
    interval(key, milliseconds, callback) {
      const [node, view] = active ? [null, active] : owner ?? [];
      if (!node) {
        if (!view) return;
        view.intervalsSeen.add(key);
      }
      const effects = view?.effects ?? timers, effect = effects.get(key);
      if (effect?.node === node) { effect.callback = callback; return; }
      // (Another element's is replaced: the same \`on mount\`, on an element made again.)
      if (effect) clearInterval(effect.id);
      const entry = { callback, id: 0, node };
      entry.id = setInterval(() => {
        if (node && !node.isConnected) { clearInterval(entry.id); effects.delete(key); return; }
        quietly(entry.callback); autoSave(); schedule(view);
      }, Math.max(16, milliseconds));
      effects.set(key, entry);
    },
    /**
     * A hole that calls a function (\`= f(a, b);\`) with a key the compiler
     * made from its arguments: if the call at this place in this view made
     * its element last time with the same key, it is put back without the
     * call. ("" is never reused.)
     */
    memoHit(key) {
      if (!key || !active) return false;
      const entry = active.memo?.get(here());
      if (entry?.key !== key || !connected(entry.node)) return false;
      memoNode = entry.node;
      return true;
    },
    memoLast() { return memoNode; },
    memoKeep(key, node) { if (key && active) (active.memo ??= new Map()).set(here(), { key, node }); },
    after(callback) { afterRender.push(callback); schedule(); },
    focus(id) { afterRender.push(() => document.getElementById(id)?.focus()); schedule(); },
    cleanup(callback) { if (active) active.cleanupCallbacks[active.cleanupIndex++] = callback; },
    pushGlobal: key => keys.push({ value: String(key), explicit: true, global: true, depth: frames.length }),
    pushKey: key => keys.push({ value: String(key), explicit: true, depth: frames.length }),
    pushCall: key => keys.push({ value: key, explicit: false }),
    popKey: () => keys.pop(),
  };
  return api;
})(); } \\/;
        install();
    }
    fn page(root: Externref) Void {
        // The page's <html>: in place of the document's, with the styles Wutu
        // has put in the old head (a prerendered page adopts its own: no swap).
        // (A head with no style at all: WebKit lays out no new <html> then, so one, empty.)
        let attach: fun(Externref) Void = @es/\\ root=>{if(root===document.documentElement)return;const head=root.querySelector(':scope>head')??root.insertBefore(document.createElement('head'),root.firstChild);for(const s of document.head.querySelectorAll('style,[data-wutu-style]'))head.append(s);if(!head.querySelector('style,link'))head.append(document.createElement('style'));document.replaceChild(root,document.documentElement)} \\/;
        attach(root);
    }
    fn storage_init() Void {
        init();
        let install: fun() Void = @es/\\ () => { (function installWutuStorage(api) {
  if (api.store) return;
  // A non-finite F64 becomes null in JSON; keep the other stored fields.
  api.storageReviveF64 = value => value === null ? 0 : value;
  const stores = new Map();
  const DEBOUNCE_MS = 180;
  let timer;

  function report(cause) {
    const message = String(cause.message ?? cause);
    if (api.storageError === message) return;
    api.storageError = message;
    api.notify();
  }

  function flush() {
    clearTimeout(timer); timer = 0;
    for (const [key, store] of stores) {
      if (!store.dirty || store.conflict) continue;
      try {
        const value = api.quietly(store.encode);
        if (value !== store.last) {
          localStorage.setItem(key, value);
          store.last = value;
        }
        store.dirty = false;
      } catch (cause) {
        report(cause);
      }
    }
  }

  function save(key) {
    const store = stores.get(key);
    if (!store) return;
    store.conflict = false;
    store.dirty = true;
    // (A timer already waiting is kept: one every render restarts never fires while a clock ticks.)
    if (!timer) timer = setTimeout(flush, DEBOUNCE_MS);
  }

  api.flush = flush;
  api.save = save;
  api.autoSave = () => {
    for (const [key, store] of stores) if (!store.manual && !store.conflict) save(key);
  };
  api.store = (key, encode, manual = false, apply = null) => {
    let last = null;
    try { last = localStorage.getItem(key); } catch { /* no store: reads '' */ }
    stores.set(key, { encode, manual, apply, last, dirty: false });
  };
  api.reload = key => {
    const store = stores.get(key);
    if (!store) return;
    try {
      const raw = localStorage.getItem(key);
      api.quietly(() => store.apply?.(raw ?? ''));
      store.last = raw;
      store.dirty = false;
      store.conflict = false;
      api.storageError = '';
      api.refresh();
    } catch (cause) {
      report(cause);
    }
  };

  const on = (...a) => globalThis.addEventListener?.(...a); on('pagehide', flush);
  on('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  on('storage', event => {
    // A null key is another tab's clear(): every store is removed.
    for (const store of event.key === null ? [...stores.values()] : [stores.get(event.key)]) {
      if (!store) continue;
      if (store.dirty) {
        store.conflict = true;
        clearTimeout(timer); timer = 0;
        report('Unsaved local changes conflict with another tab. Reload or explicitly save to keep this tab.');
        continue;
      }
      try {
        api.quietly(() => store.apply?.(event.newValue ?? ''));
        store.last = event.newValue;
        api.storageError = '';
        api.refresh();
      } catch (cause) {
        report(cause);
      }
    }
  });
})(globalThis.__utuWutu); } \\/;
        install();
    }
    fn stored_load(key: Str) Str {
        let load: fun(Str) Str = @es/\\ key=>{try{return localStorage.getItem(key)??'';}catch(e){globalThis.__utuWutu.storageError=String(e.message??e);return '';}} \\/;
        return load(key);
    }
    fn stored_register(key: Str, encode: cl() Str, manual: Bool, apply: cl(Str) Void) Void {
        let register: fun(Str,cl() Str,Bool,cl(Str) Void) Void = @es/\\ (key,encode,manual,apply)=>globalThis.__utuWutu.store(key,encode,!!manual,apply) \\/;
        register(key,encode,manual,apply);
    }
    /// A shared stylesheet (\`@style\`, \`@document\`), installed once.
    fn style(sheet: Str) Void {
        init();
        let install: fun(Str) Void = @es/\\ (function wutuStyle(sheet) {
  /** A shared sheet joins the \`wutu.document\` layer, below element styles; its \`@import\`s go first. */
  function layered(css) {
    // (No regex here: this source ships inside an @es envelope, where a slash
    // next to a backslash would end it.)
    let imports = '', rest = '', i = 0;
    for (let at = css.indexOf('@import', i); at >= 0; at = css.indexOf('@import', i)) {
      // (The \`;\` outside strings and parentheses: a font URL may have some.)
      let end = -1, quote = '', depth = 0;
      for (let j = at; j < css.length && end < 0; j++) {
        const c = css[j];
        if (quote) { if (c === '\\\\') j++; else if (c === quote) quote = ''; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === '(') depth++;
        else if (c === ')') depth--;
        else if (c === ';' && depth <= 0) end = j;
      }
      if (end < 0) break;
      const rule = css.slice(at, end);
      rest += css.slice(i, at);
      imports += rule.includes('layer(') ? rule + ';' : rule + ' layer(wutu.document);';
      i = end + 1;
    }
    rest += css.slice(i);
    return imports + (rest.trim() ? '@layer wutu.document{' + rest + '}' : '');
  }

  const installed = globalThis.__wutuStyles ??= new Set();
  const css = layered(sheet);
  if (installed.has(css)) return;
  installed.add(css);
  // Prerendered pages already contain their sheets.
  if ([...document.querySelectorAll('style')].some(node => node.textContent === css)) return;
  const node = document.createElement('style');
  node.setAttribute('data-wutu-style', '');
  node.textContent = css;
  document.head.append(node);
}) \\/;
        install(sheet);
    }
    fn invalidate(name: Str) Void {
        let call: fun(Str) Void = @es/\\ (name)=>globalThis.__utuWutu?.invalidate(name) \\/;
        call(name);
    }
    fn save(key: Str) Void {
        let call: fun(Str) Void = @es/\\ (key)=>globalThis.__utuWutu?.save?.(key) \\/;
        call(key);
    }
    fn flush() Void {
        let call: fun() Void = @es/\\ ()=>globalThis.__utuWutu?.flush?.() \\/;
        call();
    }
    fn focus(id: Str) Void {
        let call: fun(Str) Void = @es/\\ (id)=>globalThis.__utuWutu?.focus(id) \\/;
        call(id);
    }
    fn after_render(callback: cl() Void) Void {
        let call: fun(cl() Void) Void = @es/\\ (callback)=>globalThis.__utuWutu?.after(callback) \\/;
        call(callback);
    }
    fn on_cleanup(callback: cl() Void) Void {
        let call: fun(cl() Void) Void = @es/\\ (callback)=>globalThis.__utuWutu?.cleanup(callback) \\/;
        call(callback);
    }
    /// A template's text hole (\`= x;\`): a number or a Bool shows as its
    /// \`str()\`, a Str or a node as itself. The compiler picks which, by
    /// x's type; this body is never what runs.
    fn show_list(values: Array[$T]) Externref {
        let make: fun() Externref = @es/\\ ()=>[] \\/;
        let push: fun(Externref, Externref) Void = @es/\\ (a,v)=>{a.push(v)} \\/;
        let begin_item: fun(I32) Void = @es/\\ i=>globalThis.__utuWutu.pushCall('list:'+i) \\/;
        let end_item: fun() Void = @es/\\ ()=>globalThis.__utuWutu.popKey() \\/;
        let result = make();
        for (values, 0 ..< values.len()) |value, index| {
            begin_item(index);
            push(result, wutu.show(value));
            end_item();
        }
        return result;
    }
    fn show(value: Externref) Externref {
        return value;
    }
    /// A keyed loop's key (\`key k\`) as text: a Str is itself, a number or
    /// a Bool its \`str()\`. The compiler picks which; this body is never
    /// what runs.
    fn key_text(value: Externref) Str {
        return "";
    }
    /// \`bind:number\`'s number \`x\` as \`like\`'s type (\`x.i32()\`, \u2026). The
    /// compiler converts; this body is never what runs.
    fn number_as(x: Externref, like: Externref) Externref {
        return like;
    }
    /// A text hole's reuse key (\`= f(a, b);\`): the compiler makes it, from
    /// the call and its arguments; this body is never what runs.
    fn memo_key(call: Externref, key: Str) Str {
        return key;
    }
    fn route() Str {
        let call: fun() Str = @es/\\ ()=>location.hash.slice(1)||"/" \\/;
        return call();
    }
    fn number(value: I32) Str {
        let format: fun(I32) Str = @es/\\ value=>String(value) \\/;
        return format(value);
    }
    fn money(cents: I32) Str {
        let format: fun(I32) Str = @es/\\ cents=>(cents<0?"-$":"$")+(Math.abs(cents)/100).toFixed(2) \\/;
        return format(cents);
    }
    fn decimal(value: F64, digits: I32) Str {
        let format: fun(F64,I32) Str = @es/\\ (value,digits)=>value.toFixed(Math.max(0,Math.min(20,digits))) \\/;
        return format(value,digits);
    }
    fn reload_store(key: Str) Void {
        let reload: fun(Str) Void = @es/\\ key=>globalThis.__utuWutu?.reload?.(key) \\/;
        reload(key);
    }
    fn interval(key: Str, milliseconds: F64, callback: cl() Void) Void {
        let start: fun(Str, F64, cl() Void) Void = @es/\\ (key,ms,callback)=>globalThis.__utuWutu?.interval(key,ms,callback) \\/;
        start(key,milliseconds,callback);
    }
    fn storage_error() Str {
        let read: fun() Str = @es/\\ () => globalThis.__utuWutu?.storageError ?? "" \\/;
        return read();
    }
    fn refresh() Void {
        let update: fun() Void = @es/\\ () => globalThis.__utuWutu?.refresh() \\/;
        update();
    }
    /// Every view redraws once, after what runs now (a handler, a callback):
    /// calls made meanwhile, and the handler's own redraw, are that one.
    /// From a render it does nothing. (refresh() redraws at once.)
    fn redraw() Void {
        let update: fun() Void = @es/\\ () => globalThis.__utuWutu?.redraw() \\/;
        update();
    }
}
`.replaceAll("@@IR_WASM@@",w)]]);O.set("std:Browser",Ye);O.set("std:JS",He);O.set("std:Web",Ze);O.set("std:Worker",Xe);function Qe(e,t,n){let r=t.findIndex(b=>b.key===n);if(r<0)throw new Error(`no loaded file ${n}`);let a=e.file_first_token(r),i=e.file_end_token(r),s=new Uint8Array(e.node_kind.buffer),d=new Int32Array(e.node_first.buffer),l=new Int32Array(e.node_last.buffer),p=new Int32Array(e.node_child.buffer),u=new Int32Array(e.node_next.buffer),o=-1;for(let b=0,c=e.node_count();b<c;b++)if(s[b]===0&&d[b]>=a&&l[b]<=i){o=b;break}if(o<0)throw new Error(`no syntax tree for ${n}`);let f=new Map,m=b=>{let c=s[b];return f.has(c)||f.set(c,e.node_kind_name(c)),f.get(c)},y=b=>{let c=[];for(let h=p[b];h>=0;h=u[h])c.push(y(h));return`(${m(b)}${c.length?` ${c.join(" ")}`:""})`};return y(o)}function pt(e,t){let n=new TextEncoder().encode(t),r=e.source(n.length);return new Uint8Array(e.src.buffer).set(n,r),e.tokens(n.length),e.nodes(n.length)<0?null:Qe(e,[{key:"<source>"}],"<source>")}var ne={binding:"#2563eb",call:"#059669",import:"#d97706",type:"#7c3aed"},en={binding:"name resolves to declaration",call:"call reaches function",import:"module imports file",type:"expression uses type"};function nn(e,t,n){let r=X(e,t),a=D(t),i=t.find(c=>c.key===n);if(!i)throw new Error(`no loaded file ${n}`);let s=[],d=new Set,l=(c,h,g,x="")=>{if(!h||!g)return;let k=`${c}:${h.file}:${h.start}:${g.file}:${g.start}`;d.has(k)||(d.add(k),s.push({kind:c,from:h,to:g,label:x||en[c]}))};for(let{decl:c,at:h}of r.names(n)){let g=r.definition(c);g&&!(h.file===g.file&&h.start===g.start)&&l("binding",h,g)}let p=new Uint8Array(e.node_kind.buffer),u=new Int32Array(e.node_first.buffer),o=new Int32Array(e.node_last.buffer),f=new Int32Array(e.tok_start.buffer),m=new Int32Array(e.node_child.buffer),y=new Int32Array(e.node_next.buffer),b=new Int32Array(e.node_decl.buffer);for(let c=0,h=e.node_count();c<h;c++){if(u[c]>=o[c]||f[u[c]]<i.offset||f[u[c]]>=i.offset+i.bytes.length)continue;let g=r.at(c);if(!g||g.file!==n)continue;if(e.node_kind_name(p[c])==="call_expr"){let k=m[c];if(k>=0){let _=b[k];if(_<0)for(let v=m[k];v>=0;v=y[v])b[v]>=0&&(_=b[v]);_>=0&&l("call",g,r.definition(_))}}let x=e.node_type_decl?.(c,1)??-1;x>=0&&l("type",g,r.definition(x))}for(let c=0,h=e.import_count();c<h;c++){if(t[e.import_from(c)]?.key!==n)continue;let x=a(e.import_path_start(c)),k=a(e.import_path_end(c)),_=x&&{file:x.file.key,start:x.offset,end:k?.offset??x.offset},v=new TextDecoder().decode(new Uint8Array(e.src.buffer,e.import_path_start(c),e.import_path_end(c)-e.import_path_start(c))).replace(/^['"]|['"]$/g,""),S={file:t.find(A=>A.key===v||A.key.endsWith(`/${v.replace(/^\.\//,"")}`))?.key??v,start:0,end:0};l("import",_,S,`imports ${S.file}`)}return{key:n,source:i.text,edges:s}}var F=e=>String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]);function ht(e,t,n){let{source:r,edges:a}=nn(e,t,n),i=r.split(`
`),s=[0];for(let c=0;c<r.length;c++)r[c]===`
`&&s.push(c+1);let d=c=>{let h=0,g=s.length-1;for(;h<g;){let x=h+g+1>>1;s[x]<=c?h=x:g=x-1}return{x:64+(c-s[h])*8.4,y:24+h*20}},l=a.filter(c=>c.from.file===n&&c.to.file===n),p=a.filter(c=>c.from.file===n&&c.to.file!==n),u=Math.max(720,64+Math.max(40,...i.map(c=>c.length))*8.4+180),o=32+i.length*20,f=l.map(c=>{let h=d(c.from.start),g=d(c.to.start),x=Math.min(120,24+Math.abs(h.y-g.y)*.35);return`<path class="edge ${c.kind}" d="M${h.x} ${h.y-5} C${h.x+x} ${h.y-24},${g.x+x} ${g.y-24},${g.x} ${g.y-5}" stroke="${ne[c.kind]}"><title>${F(c.label)}</title></path>`}).join(`
`),m=i.map((c,h)=>`<text class="ln" x="8" y="${24+h*20}">${h+1}</text><text class="src" x="64" y="${24+h*20}">${F(c)}</text>`).join(`
`),y=Object.keys(ne).map(c=>`<label><input type="checkbox" data-kind="${c}" checked><span style="color:${ne[c]}">\u25CF</span> ${F(en[c])} (${a.filter(h=>h.kind===c).length})</label>`).join(" "),b=p.map(c=>`<li>${F(c.label)} \u2014 ${F(c.to.file)}</li>`).join("");return`<!doctype html><meta charset="utf-8"><title>utu graphs \u2014 ${F(n)}</title>
<style>body{font:13px system-ui,sans-serif;color:CanvasText;background:Canvas;margin:24px}h1{font-size:16px}.legend{display:flex;gap:16px;flex-wrap:wrap;margin:12px 0}.wrap{overflow:auto;border:1px solid #8886;border-radius:6px}svg{display:block;font:12px ui-monospace,monospace;white-space:pre}.ln{fill:#888}.src{fill:CanvasText}.edge{fill:none;stroke-width:1.5;opacity:.7}.edge:hover{opacity:1;stroke-width:2.5}.edge.off{display:none}</style>
<h1>Compiler graphs</h1><p>${F(n)}</p><div class="legend">${y}</div>
<div class="wrap"><svg width="${u}" height="${o}" viewBox="0 0 ${u} ${o}">${f}${m}</svg></div>
${b?`<h2>Other files</h2><ul>${b}</ul>`:""}
<script>for(const box of document.querySelectorAll('input[data-kind]'))box.addEventListener('change',()=>{for(const edge of document.querySelectorAll('.edge.'+box.dataset.kind))edge.classList.toggle('off',!box.checked)})</script>`}async function bt(e,{map:t=null,files:n=[],source:r=!1}={}){let{print:a}=await import("./wasm-tools-4LXQBNK6.js").catch(o=>{throw o?.code!=="ERR_MODULE_NOT_FOUND"?o:Object.assign(new Error("WebAssembly text needs @bytecodealliance/jco-transpile"),{missing:"@bytecodealliance/jco-transpile"})}),i=await a(e);if(!r||!t?.functions?.length||!n.length)return i;let s=new Map(n.map(o=>[o.key,o])),d=new Map(n.map(o=>[o.key,o.text.split(/\r?\n/)])),l=new Map;for(let o of t.entries??[])o.ownerAt==null||!o.file||!o.line||(l.has(o.ownerAt)||l.set(o.ownerAt,[]),l.get(o.ownerAt).push(o));let p=new Map,u=o=>{for(let f=n.length-1;f>=0;f--){let m=n[f];if(o<m.offset||o>=m.offset+m.bytes.length)continue;let y=new TextDecoder().decode(m.bytes.subarray(0,o-m.offset));return{file:m,line:y.split(`
`).length}}return null};for(let o=0;o<t.functions.length;o++){let f=t.functions[o];if(f==null)continue;let m=u(f);if(!m)continue;let y=l.get(f)??[],b=new Map([[`${m.file.key}:${m.line}`,m.line]]);for(let h of y)b.set(`${h.file}:${h.line}`,h.line);let c=[];for(let h of[...b.keys()].sort((g,x)=>g.localeCompare(x,void 0,{numeric:!0})).slice(0,80)){let g=h.lastIndexOf(":"),x=s.get(h.slice(0,g)),k=Number(h.slice(g+1));if(!x)continue;let _=d.get(x.key)?.[k-1]?.trim()??"";c.push(`  ;; ${h.replace(/[\r\n]/g," ")} ${_.replace(/[\r\n]/g," ")}`)}p.set(o,c.join(`
`))}return i.replace(/^(\s*)\(func (?:\$[^\s]+ )?\(;([0-9]+);\)/gm,(o,f,m)=>{let y=p.get(Number(m));return y?`${y}
${o}`:o})}export{P as MODES,G as OPTIMIZE,O as PLATFORM_SOURCES,T as ROLE,L as TARGET,H as builtModule,Ln as catalogStdlib,bn as compile,qe as compileProgram,et as formatDiagnostics,ot as glueSource,nn as graphData,Z as instantiate,hn as loadCompiler,Y as loadProgram,lt as loaderSource,pt as parseSyntaxTree,bt as printWat,X as programIndex,Ve as readDiagnostics,ht as renderGraphHtml,Qe as syntaxTree};
