document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const vsSlider = document.getElementById('vs-slider');
    const vsInput = document.getElementById('vs-input');
    const vsVal = document.getElementById('vs-val');
    const ledSelect = document.getElementById('led-select');
    const resistorSelect = document.getElementById('resistor-select');
    
    const meterVf = document.getElementById('meter-vf');
    const meterIf = document.getElementById('meter-if');
    const meterP = document.getElementById('meter-p');
    const meterVth = document.getElementById('meter-vth');
    
    const svgVfVal = document.getElementById('svg-vf-val');
    const svgIfVal = document.getElementById('svg-if-val');
    const svgVsVal = document.getElementById('svg-vs-val');
    const svgRVal = document.getElementById('svg-r-val');
    const ledTriangle = document.getElementById('led-triangle');
    const ledRay1 = document.getElementById('led-ray-1');
    const ledRay2 = document.getElementById('led-ray-2');
    const electronFlows = document.querySelectorAll('.electron-flow');
    
    const recordBtn = document.getElementById('record-btn');
    const clearBtn = document.getElementById('clear-table-btn');
    const exportBtn = document.getElementById('export-csv-btn');
    const tbody = document.querySelector('#data-table tbody');
    
    const reportBtn = document.getElementById('generate-report-btn');
    const modal = document.getElementById('report-modal');
    const closeBtn = document.getElementById('close-modal-btn');
    const reportBody = document.getElementById('report-body');

    // State
    let currentData = [];
    let state = { Vs: 0, R: 220, type: 'red', Vf: 0, If: 0, P: 0 };
    
    const ledColors = {
        red: '#ef4444',
        green: '#22c55e',
        blue: '#3b82f6'
    };

    // Physics Engine
    function solveDiode(Vs, R, type) {
        const params = {
            red: { Is: 1.02e-11, nVt: 0.0935, Vth: 1.72 },
            green: { Is: 4.3e-12, nVt: 0.1168, Vth: 2.25 },
            blue: { Is: 2.9e-12, nVt: 0.150, Vth: 2.95 }
        };
        const { Is, nVt } = params[type];
        
        if (Vs <= 0) return { Vd: 0, Id: 0 };
        
        let Vd = Math.min(Vs, params[type].Vth + 0.2); 
        for (let i = 0; i < 20; i++) {
            let expTerm = Math.exp(Math.min(Vd / nVt, 700));
            let Id = Is * (expTerm - 1);
            let f = Vd + Id * R - Vs;
            let f_prime = 1 + (R * Is / nVt) * expTerm;
            let dV = f / f_prime;
            if (dV > 0.1) dV = 0.1;
            if (dV < -0.1) dV = -0.1;
            Vd = Vd - dV;
        }
        let Id = Is * (Math.exp(Math.min(Vd / nVt, 700)) - 1);
        if (Id < 0) { Id = 0; Vd = Vs; }
        return { Vd, Id };
    }

    // Graph Class
    class Graph {
        constructor(canvasId, title, xLabel, yLabel, color, maxYFixed) {
            this.canvas = document.getElementById(canvasId);
            this.ctx = this.canvas.getContext('2d');
            this.title = title;
            this.xLabel = xLabel;
            this.yLabel = yLabel;
            this.color = color;
            this.maxYFixed = maxYFixed;
            this.data = [];
            this.liveX = null;
            this.liveY = null;
            
            this.mouseX = null;
            this.mouseY = null;
            this.isHovering = false;
            
            this.resize();
            window.addEventListener('resize', () => this.resize());
            
            this.canvas.addEventListener('mousemove', (e) => {
                const rect = this.canvas.getBoundingClientRect();
                this.mouseX = e.clientX - rect.left;
                this.mouseY = e.clientY - rect.top;
                this.isHovering = true;
                this.draw();
            });
            this.canvas.addEventListener('mouseleave', () => {
                this.isHovering = false;
                this.draw();
            });
        }
        
        resize() {
            const w = this.canvas.clientWidth;
            const h = this.canvas.clientHeight;
            if (w === 0 || h === 0) return;
            this.canvas.width = w;
            this.canvas.height = h;
            this.draw();
        }
        
        setData(dataArray, xKey, yKey) {
            this.data = dataArray.map(d => ({ x: d[xKey], y: d[yKey] }));
            this.draw();
        }
        
        setLivePoint(x, y) {
            this.liveX = x;
            this.liveY = y;
            this.draw();
        }
        
        clear() {
            this.data = [];
            this.draw();
        }
        
        draw() {
            const { ctx, canvas, data, liveX, liveY } = this;
            if (!ctx || canvas.width === 0) return;
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            const padding = 55;
            const w = canvas.width - padding * 2;
            const h = canvas.height - padding * 2;
            
            if (w <= 0 || h <= 0) return;
            
            // Background & Axes
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padding, padding);
            ctx.lineTo(padding, canvas.height - padding);
            ctx.lineTo(canvas.width - padding, canvas.height - padding);
            ctx.stroke();
            
            // Labels
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(this.xLabel, canvas.width / 2, canvas.height - 15);
            ctx.save();
            ctx.translate(15, canvas.height / 2);
            ctx.rotate(-Math.PI / 2);
            ctx.fillText(this.yLabel, 0, 0);
            ctx.restore();
            
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 14px Inter';
            ctx.fillText(this.title, canvas.width / 2, 25);
            
            // Fixed SCALES for perfect stability
            const maxX = 5;
            const maxY = this.maxYFixed;
            
            const scaleX = w / maxX;
            const scaleY = h / maxY;
            
            // Grid
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.beginPath();
            for(let i=1; i<=5; i++) {
                let x = padding + (w/5) * i;
                let y = canvas.height - padding - (h/5) * i;
                ctx.moveTo(x, padding); ctx.lineTo(x, canvas.height - padding);
                ctx.moveTo(padding, y); ctx.lineTo(canvas.width - padding, y);
                
                ctx.fillStyle = '#64748b';
                ctx.textAlign = 'right';
                ctx.fillText((maxY/5 * i).toFixed(1), padding - 8, y + 4);
                ctx.textAlign = 'center';
                ctx.fillText((maxX/5 * i).toFixed(2), x, canvas.height - padding + 20);
            }
            ctx.stroke();
            
            // Clip region
            ctx.save();
            ctx.beginPath();
            ctx.rect(padding, padding, w, h);
            ctx.clip();
            
            // Draw Recorded Data
            if (data.length > 0) {
                ctx.strokeStyle = this.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                
                // Anchor to 0,0
                ctx.moveTo(padding, canvas.height - padding);
                
                data.forEach((p) => {
                    let cx = padding + p.x * scaleX;
                    let cy = canvas.height - padding - p.y * scaleY;
                    ctx.lineTo(cx, cy);
                });
                ctx.stroke();
                
                // Points
                ctx.fillStyle = '#fff';
                // Origin Point
                ctx.beginPath();
                ctx.arc(padding, canvas.height - padding, 4, 0, Math.PI*2);
                ctx.fill();
                
                data.forEach(p => {
                    let cx = padding + p.x * scaleX;
                    let cy = canvas.height - padding - p.y * scaleY;
                    ctx.beginPath();
                    ctx.arc(cx, cy, 4, 0, Math.PI*2);
                    ctx.fill();
                });
            }
            
            // Live point marker
            if (liveX !== null && liveY !== null) {
                let lx = padding + liveX * scaleX;
                let ly = canvas.height - padding - liveY * scaleY;
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(lx, ly, 6, 0, Math.PI*2);
                ctx.fill();
                
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(lx, padding); ctx.lineTo(lx, canvas.height - padding);
                ctx.moveTo(padding, ly); ctx.lineTo(canvas.width - padding, ly);
                ctx.stroke();
            }
            
            // Hover Tooltip
            if (this.isHovering && this.mouseX !== null && this.mouseY !== null) {
                if (this.mouseX >= padding && this.mouseX <= canvas.width - padding && 
                    this.mouseY >= padding && this.mouseY <= canvas.height - padding) {
                    
                    let valX = (this.mouseX - padding) / scaleX;
                    let valY = (canvas.height - padding - this.mouseY) / scaleY;
                    
                    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                    ctx.beginPath();
                    ctx.moveTo(this.mouseX, padding);
                    ctx.lineTo(this.mouseX, canvas.height - padding);
                    ctx.moveTo(padding, this.mouseY);
                    ctx.lineTo(canvas.width - padding, this.mouseY);
                    ctx.stroke();
                    
                    ctx.fillStyle = 'rgba(0,0,0,0.8)';
                    ctx.fillRect(this.mouseX + 10, this.mouseY - 35, 90, 45);
                    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                    ctx.strokeRect(this.mouseX + 10, this.mouseY - 35, 90, 45);
                    
                    ctx.fillStyle = '#38bdf8';
                    ctx.font = '11px Courier New';
                    ctx.textAlign = 'left';
                    ctx.fillText(`X: ${valX.toFixed(2)}`, this.mouseX + 15, this.mouseY - 20);
                    ctx.fillStyle = '#a855f7';
                    ctx.fillText(`Y: ${valY.toFixed(2)}`, this.mouseX + 15, this.mouseY - 5);
                }
            }
            
            ctx.restore();
        }
    }

    const ivGraph = new Graph('iv-graph', 'I-V Characteristics', 'Forward Voltage Vf (V)', 'Forward Current If (mA)', '#38bdf8', 30);
    const pvGraph = new Graph('pv-graph', 'Power Characteristics', 'Forward Voltage Vf (V)', 'Power (mW)', '#a855f7', 150);

    function calculateVth(data) {
        if(data.length < 3) return null;
        let maxSlope = 0;
        let maxSlopeIdx = -1;
        for(let i=1; i<data.length; i++) {
            let dV = data[i].Vf - data[i-1].Vf;
            let dI = data[i].If - data[i-1].If;
            if(dV > 0.01) {
                let slope = dI / dV;
                if(slope > maxSlope) {
                    maxSlope = slope;
                    maxSlopeIdx = i;
                }
            }
        }
        if(maxSlope < 0.5) return null;
        let pt = data[maxSlopeIdx];
        let vth = pt.Vf - pt.If / maxSlope;
        return vth > 0 ? vth : null;
    }

    function updateSimulation() {
        state.Vs = parseFloat(vsSlider.value);
        state.R = parseFloat(resistorSelect.value);
        state.type = ledSelect.value;
        
        const currentColor = ledColors[state.type];
        document.documentElement.style.setProperty('--current-led', currentColor);
        
        const { Vd, Id } = solveDiode(state.Vs, state.R, state.type);
        state.Vf = Vd;
        state.If = Id * 1000;
        state.P = state.Vf * state.If;
        
        meterVf.textContent = state.Vf.toFixed(2) + ' V';
        meterIf.textContent = state.If.toFixed(2) + ' mA';
        meterP.textContent = state.P.toFixed(2) + ' mW';
        
        vsVal.textContent = state.Vs.toFixed(2);
        if(document.activeElement !== vsInput) vsInput.value = state.Vs.toFixed(2);
        
        svgVsVal.textContent = state.Vs.toFixed(2) + 'V';
        svgVfVal.textContent = state.Vf.toFixed(2) + 'V';
        svgIfVal.textContent = state.If.toFixed(2) + 'mA';
        svgRVal.textContent = state.R;
        
        const intensity = Math.min(state.If / 20, 1);
        document.documentElement.style.setProperty('--led-intensity', intensity * 0.85);
        ledTriangle.setAttribute('filter', intensity > 0.05 ? 'url(#glow)' : 'none');
        ledRay1.setAttribute('opacity', intensity);
        ledRay2.setAttribute('opacity', intensity);
        
        if (state.If > 0.1) {
            const duration = Math.max(0.15, 2 - (state.If / 20) * 1.85);
            electronFlows.forEach(w => {
                w.style.animation = `flow ${duration}s linear infinite`;
                w.style.opacity = 1;
            });
        } else {
            electronFlows.forEach(w => {
                w.style.animation = 'none';
                w.style.opacity = 0;
            });
        }
        
        ivGraph.setLivePoint(state.Vf, state.If);
        pvGraph.setLivePoint(state.Vf, state.P);
    }

    function renderTable() {
        tbody.innerHTML = '';
        currentData.forEach((d, i) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${i + 1}</td>
                <td>${d.Vs.toFixed(2)}</td>
                <td>${d.Vf.toFixed(2)}</td>
                <td>${d.If.toFixed(2)}</td>
                <td>${d.P.toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
        });
        tbody.parentElement.parentElement.scrollTop = tbody.parentElement.parentElement.scrollHeight;
    }

    // Event Listeners
    vsSlider.addEventListener('input', updateSimulation);
    vsInput.addEventListener('input', () => {
        let val = parseFloat(vsInput.value);
        if(isNaN(val)) val = 0;
        if(val < 0) val = 0;
        if(val > 5) val = 5;
        vsSlider.value = val;
        updateSimulation();
    });
    
    ledSelect.addEventListener('change', () => {
        clearData();
        updateSimulation();
    });
    
    resistorSelect.addEventListener('change', () => {
        clearData();
        updateSimulation();
    });
    
    recordBtn.addEventListener('click', () => {
        if (currentData.length > 0 && currentData[currentData.length - 1].Vs === state.Vs) {
            return;
        }
        
        currentData.push({
            Vs: state.Vs,
            Vf: state.Vf,
            If: state.If,
            P: state.P
        });
        
        currentData.sort((a, b) => a.Vs - b.Vs);
        
        renderTable();
        
        ivGraph.setData(currentData, 'Vf', 'If');
        pvGraph.setData(currentData, 'Vf', 'P');
        
        const estVth = calculateVth(currentData);
        meterVth.textContent = estVth ? estVth.toFixed(2) + ' V' : '- V';
    });
    
    clearBtn.addEventListener('click', clearData);
    
    function clearData() {
        currentData = [];
        renderTable();
        ivGraph.clear();
        pvGraph.clear();
        meterVth.textContent = '- V';
        updateSimulation();
    }
    
    exportBtn.addEventListener('click', () => {
        if(currentData.length === 0) {
            alert('No data to export.');
            return;
        }
        let csv = 'Step,Vs (V),Vf (V),If (mA),Power (mW)\n';
        currentData.forEach((d, i) => {
            csv += `${i+1},${d.Vs.toFixed(2)},${d.Vf.toFixed(2)},${d.If.toFixed(2)},${d.P.toFixed(2)}\n`;
        });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${state.type}_led_experiment_data.csv`;
        a.click();
        URL.revokeObjectURL(url);
    });
    
    reportBtn.addEventListener('click', () => {
        const estVth = calculateVth(currentData);
        const vthText = estVth ? estVth.toFixed(2) + ' V' : 'Not determined (Insufficient data in threshold region)';
        
        const html = `
            <h2>Experiment Report</h2>
            <h3>Determine Threshold Voltage and Power Characteristics of LEDs</h3>
            
            <h4>1. Objective</h4>
            <p>To study the V-I characteristics and Power dissipation of a <strong>${state.type.toUpperCase()} LED</strong> and determine its threshold voltage experimentally.</p>
            
            <h4>2. Apparatus Used</h4>
            <p>Variable DC Power Supply (0-5V), Current Limiting Resistor (${state.R} Ω), ${state.type.toUpperCase()} LED, Digital Voltmeter, Digital Ammeter.</p>
            
            <h4>3. Circuit Description</h4>
            <p>The circuit consists of a variable DC power supply connected in series with a current-limiting resistor and the LED. A voltmeter is connected in parallel across the LED to measure the forward voltage (Vf), and an ammeter is connected in series to measure the forward current (If).</p>
            
            <h4>4. Observation Table</h4>
            <table>
                <thead>
                    <tr><th>Step</th><th>Vs (V)</th><th>Vf (V)</th><th>If (mA)</th><th>Power (mW)</th></tr>
                </thead>
                <tbody>
                    ${currentData.map((d, i) => `
                        <tr>
                            <td>${i+1}</td>
                            <td>${d.Vs.toFixed(2)}</td>
                            <td>${d.Vf.toFixed(2)}</td>
                            <td>${d.If.toFixed(2)}</td>
                            <td>${d.P.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            ${currentData.length === 0 ? '<p style="text-align:center; color:#64748b;">No data recorded yet.</p>' : ''}
            
            <h4>5. Results & Conclusion</h4>
            <p>The experimental threshold voltage (Vth) for the ${state.type.toUpperCase()} LED was found to be approximately <strong>${vthText}</strong>.</p>
            <p>As the forward voltage exceeds the threshold voltage, the forward current increases exponentially, which is consistent with the standard diode equation behavior. The power dissipation increases rapidly once the LED is fully forward biased.</p>
        `;
        
        reportBody.innerHTML = html;
        modal.style.display = 'block';
    });
    
    closeBtn.addEventListener('click', () => modal.style.display = 'none');
    window.addEventListener('click', (e) => {
        if(e.target === modal) modal.style.display = 'none';
    });
    
    // Initial Setup
    updateSimulation();
});
