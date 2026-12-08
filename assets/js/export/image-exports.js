/* Browser-native image encoders shared by editor and store export flows. */
export async function encodeOpaquePNG(source) {
      if (typeof CompressionStream !== "function") throw new Error("This browser cannot create RGB-only PNG files. Use a current Chrome, Edge or Safari browser.");
      const width = source.width, height = source.height;
      const rgba = source.getContext("2d").getImageData(0, 0, width, height).data;
      const raw = new Uint8Array(height * (width * 3 + 1));
      for (let y = 0; y < height; y++) {
        const row = y * (width * 3 + 1), src = y * width * 4;
        raw[row] = 0;
        for (let x = 0; x < width; x++) {
          const si = src + x * 4, di = row + 1 + x * 3;
          raw[di] = rgba[si]; raw[di + 1] = rgba[si + 1]; raw[di + 2] = rgba[si + 2];
        }
      }
      const compressed = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
      const table = encodeOpaquePNG.crcTable || (encodeOpaquePNG.crcTable = Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;}));
      const crc = bytes => { let c=0xffffffff; for(const b of bytes)c=table[(c^b)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
      const chunk = (type,data) => { const out=new Uint8Array(12+data.length), view=new DataView(out.buffer); view.setUint32(0,data.length); out.set(new TextEncoder().encode(type),4); out.set(data,8); view.setUint32(8+data.length,crc(out.subarray(4,8+data.length))); return out; };
      const ihdr=new Uint8Array(13), view=new DataView(ihdr.buffer); view.setUint32(0,width); view.setUint32(4,height); ihdr[8]=8; ihdr[9]=2;
      return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",compressed),chunk("IEND",new Uint8Array())],{type:"image/png"});
    }
