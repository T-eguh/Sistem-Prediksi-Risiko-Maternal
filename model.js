// Logistic Regression Dummy Model
function predictWithModel(age, sys, dia, hr) {
// Koefisien dummy untuk demo (gunakan model asli di proyek nyata)
const z = -5 + 0.03*age + 0.02*sys + 0.01*dia + 0.015*hr;
// Fungsi sigmoid untuk mendapatkan probabilitas antara 0 dan 1
const prob = 1 / (1 + Math.exp(-z)); 
return {
prob: prob,
z: z.toFixed(3),
label: prob > 0.5 ? "High" : "Low"
};
}