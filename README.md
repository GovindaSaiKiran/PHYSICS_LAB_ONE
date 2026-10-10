# PHYSICS_LAB_ONE

A first-year B.Tech Physics project developed by our team to simulate and analyze the characteristics of an LED circuit.

This project is a web-based interactive simulator that helps visualize how the forward voltage, current, threshold voltage, and power of an LED vary with the applied DC source voltage and the selected resistor value.

## Project Title
LED Threshold Voltage & Power Characteristics Simulator

## Overview
This project was created as part of our 1st-year Physics lab work in B.Tech. It demonstrates the behavior of a Light Emitting Diode (LED) in a simple DC circuit and helps students understand key concepts such as:

- Forward bias operation of an LED
- Threshold voltage (Vth)
- Forward current and forward voltage relationship
- Power dissipation in the LED
- Resistor-limited current in the circuit
- Plotting I-V and P-V characteristics

## Features
- LED selection for Red, Green, and Blue LEDs
- Adjustable resistor values
- Variable DC supply voltage control
- Real-time circuit visualization using SVG
- Digital instrument display for:
  - Forward Voltage (Vf)
  - Forward Current (If)
  - Power (P)
  - Estimated Threshold Voltage (Vth)
- Observation table to record experimental readings
- CSV export of recorded data
- I-V and P-V graph generation
- Lab report generator for academic use
- Clean, responsive UI for simulation and learning

## Physics Concept
The LED is a semiconductor diode that emits light when forward-biased. The forward voltage across the LED must exceed its threshold voltage before significant current flows. The resistor limits the current to protect the LED from excessive current.

Key formulas used in the simulator:

- Power: P = Vf × If
- Energy relation: Eg = hν = hc / λ
- Threshold relation: Vth ≈ Eg / e

## How It Works
1. Select the LED type
2. Choose a current-limiting resistor
3. Adjust the DC supply voltage
4. Observe changes in the circuit and displayed values
5. Record readings in the table
6. Generate graphs and export results

## Tech Stack
- HTML
- CSS
- JavaScript

## Project Structure
- `index.html` — Main UI layout
- `style.css` — Styling and responsive design
- `script.js` — Logic for calculations, graphs, table, and report generation

## Run the Project
Open `index.html` in a browser to use the simulator.

You can also run it using a local web server if needed, for example:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Academic Use
This project is useful for understanding LED characteristics in a physics laboratory setting and can be used to support experiments related to:

- Semiconductor diode behavior
- Optical emission and energy gap
- Circuit analysis
- Experimental data recording and graph plotting

## Team
This project was developed by our team as a first-year B.Tech physics project. It reflects collaborative work, practical understanding, and application of basic concepts in electronics and physics.

## License
This project is intended for academic and educational use.

## Acknowledgement
We would like to thank our faculty and lab mentors for guiding us in the development and understanding of this project.
