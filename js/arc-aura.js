const vertexSource = `#version 300 es
layout(location = 0) in vec2 position;

void main() {
    gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentSource = `#version 300 es
precision highp float;

uniform vec2 resolution;
uniform float time;
uniform float charge;
out vec4 color;

float hash(float x) {
    x = fract(x * 0.1031);
    x *= x + 33.33;
    x *= x + x;
    return fract(x);
}

float noise(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    vec3 blend = f * f * (3.0 - 2.0 * f);
    float i = dot(cell, vec3(1.0, 59.0, 113.0));
    return mix(
        mix(mix(hash(i), hash(i + 1.0), blend.x), mix(hash(i + 59.0), hash(i + 60.0), blend.x), blend.y),
        mix(mix(hash(i + 113.0), hash(i + 114.0), blend.x), mix(hash(i + 172.0), hash(i + 173.0), blend.x), blend.y),
        blend.z
    );
}

float turbulence(vec3 p) {
    return 0.57 * noise(p) + 0.29 * noise(p * 2.07 + vec3(7.0, 2.0, 3.0))
        + 0.14 * noise(p * 4.31 + vec3(2.0, 5.0, 11.0));
}

// Add one emissive layer using front-to-back transmittance.
void accumulate(inout vec3 light, inout float transmittance, vec3 tint, float alpha) {
    light += tint * alpha * transmittance;
    transmittance *= 1.0 - alpha;
}

void main() {
    // The origin matches the center of the emblem inside the canvas.
    vec2 p = (gl_FragCoord.xy - resolution * vec2(0.5, 0.405)) / (resolution.y * 0.42);
    if (abs(p.x) > 1.04 || p.y < -0.69 || p.y > 1.32) {
        color = vec4(0.0);
        return;
    }

    vec3 light = vec3(0.0);
    float transmittance = 1.0;
    float height = smoothstep(-0.38, 1.13, p.y);
    float envelope = smoothstep(-0.65, -0.39, p.y) * (1.0 - smoothstep(0.54, 1.27, p.y));
    float lane = mix(0.2, 0.41, smoothstep(-0.52, -0.07, p.y));
    lane = mix(lane, 0.12, smoothstep(0.12, 1.09, p.y));
    float sway = sin(p.y * 4.9 - time * 1.25) * (0.02 + 0.118 * height);

    // The narrow, hotter strands sit in front of the mist.
    for (int strand = 0; strand < 2; strand++) {
        float side = float(strand) * 2.0 - 1.0;
        vec3 air = vec3(side * 4.8, p.y * 6.0 - time * 2.2, 5.8);
        float breakUp = turbulence(air);
        float roll = 0.048 * sin(p.y * 11.0 - time * 2.1 + side * 2.2);
        float axis = side * (lane + 0.032) + sway + roll + (breakUp - 0.5) * 0.19;
        float distanceToStrand = abs(p.x - axis);
        float core = exp(-distanceToStrand * 105.0);
        float corona = exp(-distanceToStrand * 27.0);
        float heat = smoothstep(0.24, 0.73, breakUp) * envelope;
        vec3 tint = mix(vec3(0.38, 0.32, 0.87), vec3(0.63, 0.59, 0.98), 1.0 - height * 0.83);
        accumulate(light, transmittance, tint, heat * (core * 0.57 + corona * 0.22) * (1.0 + charge * 0.23));
    }

    // Integrate eight translucent slices of two braided, rising plumes.
    for (int step = 0; step < 8; step++) {
        float z = (float(step) + 0.5) * 0.145 - 0.58;
        vec3 air = vec3(p.x * 5.0, p.y * 4.8 - time * 1.85, z * 3.7);
        float curl = noise(air * 0.57 + vec3(4.3, 3.2, 9.8)) - 0.5;
        float flow = turbulence(air + vec3(1.8 * curl, 1.05 * curl, 0.18));
        float ridge = abs(p.x - sway + curl * mix(0.13, 0.56, height) - z * 0.19) - lane;
        float width = 0.075 + 0.14 * height;
        float across = ridge / width;
        float depth = z / (0.29 + 0.12 * height);
        float cloud = exp(-0.78 * across * across - depth * depth);
        float twist = smoothstep(0.24, 0.76, flow);
        float density = cloud * envelope * twist * (0.33 + 0.12 * charge);
        float coreHeat = smoothstep(0.49, 0.82, flow) * (1.0 - 0.43 * height);
        vec3 tint = mix(vec3(0.17, 0.13, 0.60), vec3(0.35, 0.32, 0.85), 1.0 - height * 0.74);
        tint = mix(tint, vec3(0.72, 0.68, 0.96), coreHeat);
        accumulate(light, transmittance, tint, density);
    }

    // Released embers rise, cool and disappear into the same field.
    for (int index = 0; index < 11; index++) {
        float seed = float(index) + 3.0;
        float life = time * (0.28 + 0.20 * hash(seed + 18.2)) + hash(seed * 29.3);
        float age = fract(life);
        float variation = hash(seed + floor(life) * 13.3);
        float side = mix(-1.0, 1.0, step(0.5, hash(seed)));
        vec2 origin = vec2(side * mix(0.31, 0.57, variation), -0.36 + 0.13 * hash(seed + 6.4));
        vec2 drift = vec2(side * (0.13 + 0.28 * variation) * age + 0.07 * sin(age * 5.0 + seed), age * (1.12 + variation * 0.5));
        vec2 gap = p - origin - drift;
        float glow = exp(-length(gap * vec2(1.0, 0.57)) * 121.0);
        float falloff = sin(age * 3.14159) * (1.0 - 0.81 * age);
        accumulate(light, transmittance, vec3(0.69, 0.64, 0.96), min(0.85, glow * falloff * (1.65 + charge)));
    }

    float alpha = 1.0 - transmittance;
    color = vec4(light / max(alpha, 0.001), alpha);
}
`;

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;

    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;

    console.warn('ARC aura shader could not compile', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
}

function buildProgram(gl) {
    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = vertex && fragment ? gl.createProgram() : null;

    if (program) {
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
    }
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (!program || gl.getProgramParameter(program, gl.LINK_STATUS)) return program;

    console.warn('ARC aura program could not link', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
}

export function createArcAura(canvas) {
    const gl = canvas?.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        premultipliedAlpha: false,
        powerPreference: 'low-power',
    });
    if (!gl) return null;

    let uniforms = null;
    let lastFrame = { time: 0, charge: 0 };

    function initialize() {
        const program = buildProgram(gl);
        if (!program) return;

        const vertices = gl.createBuffer();
        if (!vertices) {
            gl.deleteProgram(program);
            return;
        }

        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        uniforms = {
            resolution: gl.getUniformLocation(program, 'resolution'),
            time: gl.getUniformLocation(program, 'time'),
            charge: gl.getUniformLocation(program, 'charge'),
        };
    }

    function draw(time, charge) {
        if (!uniforms) return;

        lastFrame = { time, charge };
        gl.uniform1f(uniforms.time, time);
        gl.uniform1f(uniforms.charge, charge);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!canvas.dataset.rendered) canvas.dataset.rendered = 'true';
    }

    function resize() {
        if (!uniforms || !canvas.clientWidth || !canvas.clientHeight) return;

        const { clientWidth, clientHeight } = canvas;
        const scale = Math.min(window.devicePixelRatio || 1, 1.2, 360 / Math.max(clientWidth, clientHeight));
        const width = Math.round(clientWidth * scale);
        const height = Math.round(clientHeight * scale);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform2f(uniforms.resolution, gl.drawingBufferWidth, gl.drawingBufferHeight);
        draw(lastFrame.time, lastFrame.charge);
    }

    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        uniforms = null;
        delete canvas.dataset.rendered;
    });
    canvas.addEventListener('webglcontextrestored', () => {
        initialize();
        resize();
    });

    initialize();
    return { draw, resize };
}
