#!/usr/bin/env python3
import struct
import zlib
import math

def create_png(width, height, draw_func):
    # draw_func(x, y, w, h) -> (r, g, b, a)
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0) # filter byte: None
        for x in range(width):
            r, g, b, a = draw_func(x, y, width, height)
            raw_data.extend([r, g, b, a])
            
    compressed = zlib.compress(bytes(raw_data), 9)
    
    png = bytearray(b'\x89PNG\r\n\x1a\n')
    
    # IHDR
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    png.extend(struct.pack('>I', 13) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc))
    
    # IDAT
    idat_crc = zlib.crc32(b'IDAT' + compressed)
    png.extend(struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', idat_crc))
    
    # IEND
    iend_crc = zlib.crc32(b'IEND')
    png.extend(struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc))
    
    return bytes(png)

def draw_ahourai_icon(x, y, w, h):
    # Normalized coords 0..1
    nx = x / float(w)
    ny = y / float(h)
    
    # Rounded rectangle background with smooth anti-aliased edge
    # corner radius: ~22%
    r_corner = 0.22
    dx = max(0.0, abs(nx - 0.5) - (0.5 - r_corner))
    dy = max(0.0, abs(ny - 0.5) - (0.5 - r_corner))
    dist = math.sqrt(dx * dx + dy * dy)
    
    if dist > r_corner:
        # Check subpixel border for antialiasing
        delta = (dist - r_corner) * max(w, h)
        if delta >= 1.0:
            return (0, 0, 0, 0)
        bg_alpha = max(0.0, min(1.0, 1.0 - delta))
    else:
        bg_alpha = 1.0
        
    # Gradient background: Teal-cyan (#00687a to #14b8a6)
    t = (nx + ny) / 2.0
    r_bg = int(0 * (1 - t) + 20 * t)
    g_bg = int(104 * (1 - t) + 184 * t)
    b_bg = int(122 * (1 - t) + 166 * t)
    
    # Draw two interlocking links / chain loops
    # Link 1 center: (0.42, 0.42), radius ~0.18, thickness ~0.075
    # Link 2 center: (0.58, 0.58), radius ~0.18, thickness ~0.075
    
    # Let's check distance to link 1:
    l1_cx, l1_cy = 0.42, 0.43
    d1 = math.sqrt((nx - l1_cx)**2 + (ny - l1_cy)**2)
    # stadium / oblong shape for chain link
    # segment from (0.35, 0.43) to (0.50, 0.43)
    p1x = max(0.36, min(0.48, nx))
    d_link1 = math.sqrt((nx - p1x)**2 + (ny - 0.43)**2)
    in_ring1 = abs(d_link1 - 0.13) < 0.045
    
    # Link 2 segment from (0.52, 0.57) to (0.64, 0.57)
    p2x = max(0.52, min(0.64, nx))
    d_link2 = math.sqrt((nx - p2x)**2 + (ny - 0.57)**2)
    in_ring2 = abs(d_link2 - 0.13) < 0.045
    
    # Yellow accent dot at top right (0.72, 0.28), radius 0.04
    d_dot = math.sqrt((nx - 0.72)**2 + (ny - 0.28)**2)
    in_dot = d_dot <= 0.04
    
    if in_dot:
        # Yellow dot #fde047
        fr, fg, fb = 253, 224, 71
    elif in_ring1:
        # White link #ffffff
        fr, fg, fb = 255, 255, 255
    elif in_ring2:
        # Light cyan link #e0f2fe
        fr, fg, fb = 224, 242, 254
    else:
        fr, fg, fb = r_bg, g_bg, b_bg

    final_a = int(bg_alpha * 255)
    return (fr, fg, fb, final_a)

def draw_ahourai_maskable(x, y, w, h):
    nx = x / float(w)
    ny = y / float(h)
    
    # Full bleed gradient background for Android maskable icon
    t = (nx + ny) / 2.0
    r_bg = int(0 * (1 - t) + 20 * t)
    g_bg = int(104 * (1 - t) + 184 * t)
    b_bg = int(122 * (1 - t) + 166 * t)
    
    # Safe zone: scale links to 0.7 of center
    # Center is (0.5, 0.5)
    cx, cy = 0.5, 0.5
    sx = (nx - cx) / 0.8 + cx
    sy = (ny - cy) / 0.8 + cy
    
    p1x = max(0.36, min(0.48, sx))
    d_link1 = math.sqrt((sx - p1x)**2 + (sy - 0.43)**2)
    in_ring1 = abs(d_link1 - 0.13) < 0.045
    
    p2x = max(0.52, min(0.64, sx))
    d_link2 = math.sqrt((sx - p2x)**2 + (sy - 0.57)**2)
    in_ring2 = abs(d_link2 - 0.13) < 0.045
    
    d_dot = math.sqrt((sx - 0.72)**2 + (sy - 0.28)**2)
    in_dot = d_dot <= 0.04
    
    if in_dot:
        return (253, 224, 71, 255)
    elif in_ring1:
        return (255, 255, 255, 255)
    elif in_ring2:
        return (224, 242, 254, 255)
    return (r_bg, g_bg, b_bg, 255)

for size, fname in [
    (192, 'public/pwa-192x192.png'),
    (512, 'public/pwa-512x512.png'),
    (180, 'public/apple-touch-icon.png')
]:
    png_data = create_png(size, size, draw_ahourai_icon)
    with open(fname, 'wb') as f:
        f.write(png_data)
    print(f'Generated {fname} ({size}x{size}, {len(png_data)} bytes)')

maskable_data = create_png(512, 512, draw_ahourai_maskable)
with open('public/pwa-maskable-512x512.png', 'wb') as f:
    f.write(maskable_data)
print('Generated public/pwa-maskable-512x512.png')

