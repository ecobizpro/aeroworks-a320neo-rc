import React, { useState } from 'react';
import { Check, Copy, Download, Cpu, Radio, Code2 } from 'lucide-react';
import { Language } from '../types/cad';

export const MAINBOARD_FIRMWARE_CODE = `/*
 * ============================================================================
 *  TwinJet-40 RC 1:36 Twin 40mm EDF — MAINBOARD FLIGHT CONTROLLER FIRMWARE
 *  File    : TJ40_Mainboard_STM32F405.ino
 *  Target  : STM32F405RGT6 (168 MHz ARM Cortex-M4F, 1 MB Flash, FPU)
 *            (Compatible with Arduino STM32 Core / PlatformIO genericSTM32F405RG)
 *  Radio   : NRF24L01+ PA/LNA (2.4 GHz, 16-byte struct + CRC-8 + ACK Telemetry)
 *  IMU     : MPU-6050 / ICM-42688-P (I2C1 or SPI1 — 250 Hz Stabilizer Loop)
 *  Outputs : 12x Hardware 50 Hz PWM (1000-2000 us)
 *
 *  Required Libraries (Arduino Library Manager / PlatformIO):
 *    - RF24 by TMRh20
 *    - Adafruit MPU6050 (or ICM42688)
 *    - Servo (built-in STM32duino HardwareTimer Servo)
 * ============================================================================
 */

#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <Servo.h>
#include <RF24.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>

// ---------------------- PINOUT (SESUAI DIAGRAM MAINBOARD) -------------------
// RF24L01+ PA/LNA (SPI2)
static constexpr uint8_t PIN_RF_CE    = PC4;
static constexpr uint8_t PIN_RF_CSN   = PB12;
// SPI2 SCK=PB13, MISO=PB14, MOSI=PB15 (default Hardware SPI2 atau SPIClass)

// 12x Output PWM Servo / ESC (50 Hz, 1000-2000 us)
static constexpr uint8_t PIN_ESC_L      = PA8;   // TIM1_CH1 -> Left 25A ESC (NO +5V RED!)
static constexpr uint8_t PIN_ESC_R      = PA9;   // TIM1_CH2 -> Right 25A ESC (NO +5V RED!)
static constexpr uint8_t PIN_AIL_L      = PA10;  // TIM1_CH3 -> CH1 Aileron Left (5g)
static constexpr uint8_t PIN_AIL_R      = PA11;  // TIM1_CH4 -> CH1 Aileron Right (5g)
static constexpr uint8_t PIN_ELEV       = PA0;   // TIM2_CH1 -> CH2 Elevator (5g)
static constexpr uint8_t PIN_RUDD       = PA1;   // TIM2_CH2 -> CH4 Rudder (5g)
static constexpr uint8_t PIN_FLAP_L     = PA2;   // TIM2_CH3 -> CH5 Flap Left (5g)
static constexpr uint8_t PIN_FLAP_R     = PA3;   // TIM2_CH4 -> CH5 Flap Right (5g)
static constexpr uint8_t PIN_SPOIL_L    = PB4;   // TIM3_CH1 -> CH6 Spoiler Left (5g)
static constexpr uint8_t PIN_SPOIL_R    = PB5;   // TIM3_CH2 -> CH6 Spoiler Right (5g)
static constexpr uint8_t PIN_RETRACT    = PB0;   // TIM3_CH3 -> CH7 3x Retract Y-Bus
static constexpr uint8_t PIN_NWS_STEER  = PB6;   // TIM4_CH1 -> NWS Nose Steering (5g)

// Sensor, Telemetry & Indikator
static constexpr uint8_t PIN_VBAT_ADC   = PC0;   // Divider 10k / 2.2k (max 12.6V -> 2.27V)
static constexpr uint8_t PIN_IBAT_ADC   = PC1;   // Shunt / Hall current sensor (optional)
static constexpr uint8_t PIN_BUZZER     = PC14;  // Active 3.3V piezo buzzer
static constexpr uint8_t PIN_LED_STAT   = PC13;  // Status LED (active LOW)

// ---------------------- KONSTANTA KALIBRASI & SAFETY ------------------------
static constexpr uint32_t FAILSAFE_MS      = 400;     // Cut throttle jika sinyal putus >400ms
static constexpr float    VBAT_DIV_RATIO   = 5.545f;  // (10k + 2.2k) / 2.2k
static constexpr float    VBAT_WARN_V      = 10.20f;  // 3.40 V/cell
static constexpr float    VBAT_CRIT_V      = 9.60f;   // 3.20 V/cell
static constexpr float    FLAP_SLEW_US_SEC = 750.0f;  // ~1.2 detik transit 0 -> 40 deg
static constexpr float    GYRO_KP_ROLL     = 1.45f;   // Gain rate stabilizer roll
static constexpr float    GYRO_KP_PITCH    = 1.65f;   // Gain rate stabilizer pitch
static constexpr float    GYRO_KP_YAW      = 1.15f;   // Gain rate stabilizer yaw

// ---------------------- PROTOKOL RF (16 BYTE, PACKED) -----------------------
struct __attribute__((packed)) RcCommandPacket {
  uint16_t throttle;   // 1000..2000 us (CH3)
  int16_t  roll;       // -500..+500 (CH1 Aileron)
  int16_t  pitch;      // -500..+500 (CH2 Elevator)
  int16_t  yaw;        // -500..+500 (CH4 Rudder + NWS)
  uint16_t flap;       // 1000..2000 us (CH5)
  uint16_t spoiler;    // 1000..2000 us (CH6)
  uint8_t  flags;      // bit0=ARM, bit1=GEAR_DOWN, bit2..3=GYRO_MODE (0=OFF,1=STAB)
  uint8_t  seq;        // rolling packet counter
  uint8_t  crc8;       // CRC-8 checksum
  uint8_t  reserved;
};

struct __attribute__((packed)) TelemetryAckPacket {
  uint16_t vbat_mv;    // Tegangan LiPo 3S (mV)
  uint16_t curr_10ma;  // Arus total (x10 mA)
  uint8_t  status;     // bit0=ARMED, bit1=FAILSAFE, bit2=LOW_BATT, bit3=IMU_OK
  uint8_t  last_seq;   // Echo sequence untuk hitung kualitas link
};

static uint8_t calcCrc8(const uint8_t* data, size_t len) {
  uint8_t crc = 0x00;
  for (size_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (uint8_t b = 0; b < 8; b++) {
      crc = (crc & 0x80) ? (uint8_t)((crc << 1) ^ 0x07) : (uint8_t)(crc << 1);
    }
  }
  return crc;
}

// ---------------------- OBJEK HARDWARE & STATE ------------------------------
SPIClass spiRadio(PB15, PB14, PB13); // MOSI, MISO, SCK (SPI2)
RF24 radio(PIN_RF_CE, PIN_RF_CSN);
const byte RF_ADDR[6] = "TJ40R";

Adafruit_MPU6050 mpu;
bool imuOk = false;

Servo sEscL, sEscR, sAilL, sAilR, sElev, sRudd;
Servo sFlapL, sFlapR, sSpoilL, sSpoilR, sRetract, sNws;

RcCommandPacket rxCmd = {1000, 0, 0, 0, 1000, 1000, 0x02, 0, 0, 0}; // default Gear DOWN
TelemetryAckPacket txAck = {11100, 0, 0, 0};

uint32_t lastRxMs    = 0;
uint32_t lastLoopUs  = 0;
uint32_t lastBattMs  = 0;
bool     isArmed     = false;
bool     inFailsafe  = true;
float    flapCurUs   = 1000.0f;
float    vbatFiltered = 11.4f;
float    gyroBiasX = 0, gyroBiasY = 0, gyroBiasZ = 0;

static inline int clampPwm(int us) {
  if (us < 1000) return 1000;
  if (us > 2000) return 2000;
  return us;
}

static void calibrateGyro() {
  if (!imuOk) return;
  float sx = 0, sy = 0, sz = 0;
  const int N = 200;
  for (int i = 0; i < N; i++) {
    sensors_event_t a, g, temp;
    mpu.getEvent(&a, &g, &temp);
    sx += g.gyro.x;
    sy += g.gyro.y;
    sz += g.gyro.z;
    delay(4);
  }
  gyroBiasX = sx / N;
  gyroBiasY = sy / N;
  gyroBiasZ = sz / N;
}

void setup() {
  pinMode(PIN_LED_STAT, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  digitalWrite(PIN_LED_STAT, HIGH);
  digitalWrite(PIN_BUZZER, LOW);

  analogReadResolution(12);
  Serial.begin(115200);

  // Attach semua 12 channel PWM 50 Hz
  sEscL.attach(PIN_ESC_L, 1000, 2000);
  sEscR.attach(PIN_ESC_R, 1000, 2000);
  sAilL.attach(PIN_AIL_L, 1000, 2000);
  sAilR.attach(PIN_AIL_R, 1000, 2000);
  sElev.attach(PIN_ELEV, 1000, 2000);
  sRudd.attach(PIN_RUDD, 1000, 2000);
  sFlapL.attach(PIN_FLAP_L, 1000, 2000);
  sFlapR.attach(PIN_FLAP_R, 1000, 2000);
  sSpoilL.attach(PIN_SPOIL_L, 1000, 2000);
  sSpoilR.attach(PIN_SPOIL_R, 1000, 2000);
  sRetract.attach(PIN_RETRACT, 1000, 2000);
  sNws.attach(PIN_NWS_STEER, 1000, 2000);

  // Posisi aman awal
  sEscL.writeMicroseconds(1000);
  sEscR.writeMicroseconds(1000);
  sAilL.writeMicroseconds(1500);
  sAilR.writeMicroseconds(1500);
  sElev.writeMicroseconds(1500);
  sRudd.writeMicroseconds(1500);
  sFlapL.writeMicroseconds(1000);
  sFlapR.writeMicroseconds(2000); // Mirror reverse
  sSpoilL.writeMicroseconds(1000);
  sSpoilR.writeMicroseconds(2000);
  sRetract.writeMicroseconds(1900); // Gear DOWN
  sNws.writeMicroseconds(1500);

  // Init IMU I2C1 (PB8=SCL, PB9=SDA)
  Wire.setSCL(PB8);
  Wire.setSDA(PB9);
  Wire.begin();
  Wire.setClock(400000);
  if (mpu.begin(0x68, &Wire)) {
    imuOk = true;
    mpu.setGyroRange(MPU6050_RANGE_500_DEG);
    mpu.setFilterBandwidth(MPU6050_BAND_44_HZ);
    calibrateGyro();
  }

  // Init NRF24L01+ PA/LNA (SPI2)
  spiRadio.begin();
  if (radio.begin(&spiRadio)) {
    radio.setPALevel(RF24_PA_LOW); // Gunakan RF24_PA_MAX saat uji luar ruang dgn LDO 3.3V terpisah
    radio.setDataRate(RF24_250KBPS); // Jarak lebih jauh & sensitivitas tinggi
    radio.setChannel(108);
    radio.enableAckPayload();
    radio.setPayloadSize(sizeof(RcCommandPacket));
    radio.openReadingPipe(1, RF_ADDR);
    radio.startListening();
    radio.writeAckPayload(1, &txAck, sizeof(txAck));
  }

  // Boot chime (2 beep pendek)
  for (int i = 0; i < 2; i++) {
    digitalWrite(PIN_BUZZER, HIGH); delay(70);
    digitalWrite(PIN_BUZZER, LOW);  delay(70);
  }
  lastLoopUs = micros();
}

void loop() {
  uint32_t nowMs = millis();

  // 1) Baca paket RF + validasi CRC-8
  if (radio.available()) {
    RcCommandPacket pkt;
    radio.read(&pkt, sizeof(pkt));
    uint8_t expectCrc = calcCrc8(reinterpret_cast<uint8_t*>(&pkt), offsetof(RcCommandPacket, crc8));
    if (pkt.crc8 == expectCrc) {
      rxCmd = pkt;
      lastRxMs = nowMs;
      inFailsafe = false;
      txAck.last_seq = pkt.seq;
      radio.writeAckPayload(1, &txAck, sizeof(txAck));
    }
  }

  // 2) Failsafe check
  if (nowMs - lastRxMs > FAILSAFE_MS) {
    inFailsafe = true;
    isArmed = false;
  }

  // 3) Safety Arm / Disarm interlock
  bool reqArm = (rxCmd.flags & 0x01) != 0;
  if (!inFailsafe && reqArm && !isArmed && rxCmd.throttle < 1060) {
    isArmed = true;
  } else if (!reqArm || inFailsafe) {
    isArmed = false;
  }

  // 4) Pembacaan tegangan LiPo 3S (setiap 100 ms)
  if (nowMs - lastBattMs >= 100) {
    lastBattMs = nowMs;
    float raw = analogRead(PIN_VBAT_ADC) * (3.3f / 4095.0f) * VBAT_DIV_RATIO;
    vbatFiltered = vbatFiltered * 0.85f + raw * 0.15f;
    txAck.vbat_mv = (uint16_t)(vbatFiltered * 1000.0f);
    txAck.status = (isArmed ? 0x01 : 0) |
                   (inFailsafe ? 0x02 : 0) |
                   (vbatFiltered < VBAT_WARN_V ? 0x04 : 0) |
                   (imuOk ? 0x08 : 0);

    // Peringatan buzzer jika tegangan rendah
    bool crit = vbatFiltered < VBAT_CRIT_V && vbatFiltered > 5.0f;
    bool warn = vbatFiltered < VBAT_WARN_V && vbatFiltered > 5.0f;
    digitalWrite(PIN_BUZZER, (crit || (warn && ((nowMs / 500) % 2 == 0))) ? HIGH : LOW);
    digitalWrite(PIN_LED_STAT, inFailsafe ? ((nowMs / 150) % 2) : (isArmed ? LOW : HIGH));
  }

  // 5) Loop kendali & IMU stabilizer 250 Hz (4000 us)
  uint32_t nowUs = micros();
  if (nowUs - lastLoopUs < 4000) return;
  float dt = (nowUs - lastLoopUs) * 1e-6f;
  lastLoopUs = nowUs;

  float corrRoll = 0.0f, corrPitch = 0.0f, corrYaw = 0.0f;
  uint8_t gyroMode = (rxCmd.flags >> 2) & 0x03;

  if (imuOk && gyroMode >= 1 && !inFailsafe) {
    sensors_event_t a, g, temp;
    mpu.getEvent(&a, &g, &temp);
    float gxDeg = (g.gyro.x - gyroBiasX) * 57.2958f;
    float gyDeg = (g.gyro.y - gyroBiasY) * 57.2958f;
    float gzDeg = (g.gyro.z - gyroBiasZ) * 57.2958f;
    corrRoll  = -gxDeg * GYRO_KP_ROLL;
    corrPitch = -gyDeg * GYRO_KP_PITCH;
    corrYaw   = -gzDeg * GYRO_KP_YAW;
  }

  // 6) Hitung output PWM tiap kanal
  int thrOut = (isArmed && !inFailsafe) ? clampPwm(rxCmd.throttle) : 1000;
  bool gearDown = (rxCmd.flags & 0x02) != 0;

  // Differential + Mirror Aileron (L & R sama-sama menghadap luar sayap)
  int ailCmd = inFailsafe ? 0 : rxCmd.roll + (int)corrRoll;
  int ailL = clampPwm(1500 + ailCmd);
  int ailR = clampPwm(1500 + ailCmd); // Cek arah fisik servo! Balik tanda jika terbalik

  int elevOut = clampPwm(1500 + (inFailsafe ? 0 : rxCmd.pitch + (int)corrPitch));
  int ruddOut = clampPwm(1500 + (inFailsafe ? 0 : rxCmd.yaw   + (int)corrYaw));

  // Slow Flap Transit (~1.2 detik agar servo 5g tidak menyentak sayap)
  float flapTarget = inFailsafe ? 1000.0f : (float)clampPwm(rxCmd.flap);
  float maxStep = FLAP_SLEW_US_SEC * dt;
  if (flapTarget > flapCurUs + maxStep) flapCurUs += maxStep;
  else if (flapTarget < flapCurUs - maxStep) flapCurUs -= maxStep;
  else flapCurUs = flapTarget;
  int flapL = clampPwm((int)flapCurUs);
  int flapR = clampPwm(3000 - flapL); // Reverse mirror sayap kanan

  // Spoiler / Airbrake L & R (0-45 deg)
  int spoilL = clampPwm(inFailsafe ? 1000 : rxCmd.spoiler);
  int spoilR = clampPwm(3000 - spoilL); // Reverse mirror

  // Retract CH7 & Gear-locked NWS Steering
  int retractOut = gearDown ? 1900 : 1100;
  int nwsOut = gearDown ? clampPwm(1500 + (inFailsafe ? 0 : rxCmd.yaw)) : 1500;

  // 7) Tulis ke seluruh 12 timer PWM
  sEscL.writeMicroseconds(thrOut);
  sEscR.writeMicroseconds(thrOut);
  sAilL.writeMicroseconds(ailL);
  sAilR.writeMicroseconds(ailR);
  sElev.writeMicroseconds(elevOut);
  sRudd.writeMicroseconds(ruddOut);
  sFlapL.writeMicroseconds(flapL);
  sFlapR.writeMicroseconds(flapR);
  sSpoilL.writeMicroseconds(spoilL);
  sSpoilR.writeMicroseconds(spoilR);
  sRetract.writeMicroseconds(retractOut);
  sNws.writeMicroseconds(nwsOut);
}
`;

export const REMOTE_TX_FIRMWARE_CODE = `/*
 * ============================================================================
 *  TwinJet-40 RC 1:36 Twin 40mm EDF — REMOTE CONTROL (TRANSMITTER) FIRMWARE
 *  File    : TJ40_RemoteTX_ESP32S3.ino
 *  Target  : ESP32-S3-WROOM-1 / DevKitC-1 (240 MHz Dual-Core, USB-C Native)
 *  Radio   : NRF24L01+ PA/LNA (2.4 GHz, 16-byte struct + CRC-8 + ACK Telemetry)
 *  Display : OLED 1.3" SH1106 / 0.96" SSD1306 (I2C 0x3C)
 *
 *  Required Libraries (Arduino Library Manager / PlatformIO):
 *    - RF24 by TMRh20
 *    - Adafruit GFX Library
 *    - Adafruit SSD1306
 * ============================================================================
 */

#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <RF24.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ---------------------- PINOUT (SESUAI DIAGRAM REMOTE TX) -------------------
// Analog Inputs (ADC1 — aman digunakan bersamaan dengan RF/WiFi)
static constexpr uint8_t PIN_JOY_THR   = 1;   // Gimbal Kiri Y  (CH3 Throttle)
static constexpr uint8_t PIN_JOY_YAW   = 2;   // Gimbal Kiri X  (CH4 Rudder/NWS)
static constexpr uint8_t PIN_JOY_PITCH = 3;   // Gimbal Kanan Y (CH2 Elevator)
static constexpr uint8_t PIN_JOY_ROLL  = 4;   // Gimbal Kanan X (CH1 Aileron)
static constexpr uint8_t PIN_POT_FLAP  = 5;   // Rotary Pot     (CH5 Flap 0-40°)
static constexpr uint8_t PIN_POT_SPOIL = 6;   // Linear/Pot     (CH6 Spoiler 0-45°)

// Sakelar Digital (INPUT_PULLUP -> aktif LOW saat toggle ON)
static constexpr uint8_t PIN_SW_ARM    = 7;   // Safety Arm Switch
static constexpr uint8_t PIN_SW_GEAR   = 8;   // Retract Gear Switch (LOW = DOWN)
static constexpr uint8_t PIN_SW_GYRO   = 9;   // Gyro Stabilizer Switch (LOW = STAB)

// OLED SSD1306 (I2C)
static constexpr uint8_t PIN_OLED_SDA  = 10;
static constexpr uint8_t PIN_OLED_SCL  = 11;

// NRF24L01+ PA/LNA (FSPI / SPI)
static constexpr uint8_t PIN_RF_SCK    = 12;
static constexpr uint8_t PIN_RF_MISO   = 13;
static constexpr uint8_t PIN_RF_MOSI   = 14;
static constexpr uint8_t PIN_RF_CSN    = 17;
static constexpr uint8_t PIN_RF_CE     = 18;

// Buzzer & Monitor Baterai TX
static constexpr uint8_t PIN_BUZZER    = 15;
static constexpr uint8_t PIN_TX_VBAT   = 16;  // Divider 100k / 100k (2x, ADC2 aman krn WiFi OFF)

// ---------------------- KONFIGURASI RADIO & EXPO ----------------------------
static constexpr float EXPO_ROLL       = 0.30f; // +30% expo agar halus dekat tengah
static constexpr float EXPO_PITCH      = 0.25f; // +25% expo
static constexpr int   STICK_DEADBAND  = 12;    // Deadband (-500..+500)

struct __attribute__((packed)) RcCommandPacket {
  uint16_t throttle;
  int16_t  roll;
  int16_t  pitch;
  int16_t  yaw;
  uint16_t flap;
  uint16_t spoiler;
  uint8_t  flags;      // bit0=ARM, bit1=GEAR_DOWN, bit2..3=GYRO_MODE
  uint8_t  seq;
  uint8_t  crc8;
  uint8_t  reserved;
};

struct __attribute__((packed)) TelemetryAckPacket {
  uint16_t vbat_mv;
  uint16_t curr_10ma;
  uint8_t  status;
  uint8_t  last_seq;
};

static uint8_t calcCrc8(const uint8_t* data, size_t len) {
  uint8_t crc = 0x00;
  for (size_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (uint8_t b = 0; b < 8; b++) {
      crc = (crc & 0x80) ? (uint8_t)((crc << 1) ^ 0x07) : (uint8_t)(crc << 1);
    }
  }
  return crc;
}

RF24 radio(PIN_RF_CE, PIN_RF_CSN);
const byte RF_ADDR[6] = "TJ40R";
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

TelemetryAckPacket rxAck = {0, 0, 0, 0};
uint8_t  pktSeq      = 0;
uint32_t lastTxMs    = 0;
uint32_t lastOledMs  = 0;
uint32_t lastAckMs   = 0;
bool     linkOk      = false;
bool     oledOk      = false;

static int readAdcOversampled(uint8_t pin) {
  uint32_t sum = 0;
  for (int i = 0; i < 8; i++) sum += analogRead(pin);
  return (int)(sum >> 3); // 0..4095
}

static int applyExpo(int normVal, float expo) {
  // normVal: -500..+500
  if (abs(normVal) < STICK_DEADBAND) return 0;
  float x = (float)normVal / 500.0f;
  float y = x * (1.0f - expo) + (x * x * x) * expo;
  return (int)(y * 500.0f);
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);

  pinMode(PIN_SW_ARM,  INPUT_PULLUP);
  pinMode(PIN_SW_GEAR, INPUT_PULLUP);
  pinMode(PIN_SW_GYRO, INPUT_PULLUP);
  pinMode(PIN_BUZZER,  OUTPUT);
  digitalWrite(PIN_BUZZER, LOW);

  // Init OLED I2C
  Wire.begin(PIN_OLED_SDA, PIN_OLED_SCL);
  if (oled.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    oledOk = true;
    oled.clearDisplay();
    oled.setTextSize(1);
    oled.setTextColor(SSD1306_WHITE);
    oled.setCursor(8, 22);
    oled.println("TwinJet-40 RC TX");
    oled.setCursor(8, 36);
    oled.println("Checking Throttle...");
    oled.display();
  }

  // Startup Safety Check: blok boot jika throttle > 8% atau switch ARM aktif
  while (readAdcOversampled(PIN_JOY_THR) > 350 || digitalRead(PIN_SW_ARM) == LOW) {
    digitalWrite(PIN_BUZZER, HIGH); delay(100);
    digitalWrite(PIN_BUZZER, LOW);  delay(250);
  }

  // Init NRF24L01+ PA/LNA (gunakan regulator 3.3V khusus + cap 10uF!)
  SPI.begin(PIN_RF_SCK, PIN_RF_MISO, PIN_RF_MOSI, PIN_RF_CSN);
  if (radio.begin()) {
    radio.setPALevel(RF24_PA_LOW); // Naikkan ke HIGH/MAX saat terbang outdoor
    radio.setDataRate(RF24_250KBPS);
    radio.setChannel(108);
    radio.setRetries(3, 5);
    radio.enableAckPayload();
    radio.setPayloadSize(sizeof(RcCommandPacket));
    radio.openWritingPipe(RF_ADDR);
    radio.stopListening();
  }

  digitalWrite(PIN_BUZZER, HIGH); delay(80);
  digitalWrite(PIN_BUZZER, LOW);
}

void loop() {
  uint32_t nowMs = millis();

  // 1) Transmit paket kontrol 50 Hz (setiap 20 ms)
  if (nowMs - lastTxMs >= 20) {
    lastTxMs = nowMs;

    int rawThr   = readAdcOversampled(PIN_JOY_THR);
    int rawYaw   = readAdcOversampled(PIN_JOY_YAW);
    int rawPitch = readAdcOversampled(PIN_JOY_PITCH);
    int rawRoll  = readAdcOversampled(PIN_JOY_ROLL);
    int rawFlap  = readAdcOversampled(PIN_POT_FLAP);
    int rawSpoil = readAdcOversampled(PIN_POT_SPOIL);

    bool swArm  = (digitalRead(PIN_SW_ARM)  == LOW);
    bool swGear = (digitalRead(PIN_SW_GEAR) == LOW);
    bool swGyro = (digitalRead(PIN_SW_GYRO) == LOW);

    RcCommandPacket pkt;
    pkt.throttle = (uint16_t)map(rawThr, 0, 4095, 1000, 2000);
    pkt.roll     = (int16_t)applyExpo(map(rawRoll,  0, 4095, -500, 500), EXPO_ROLL);
    pkt.pitch    = (int16_t)applyExpo(map(rawPitch, 0, 4095, -500, 500), EXPO_PITCH);
    pkt.yaw      = (int16_t)applyExpo(map(rawYaw,   0, 4095, -500, 500), 0.15f);
    pkt.flap     = (uint16_t)map(rawFlap,  0, 4095, 1000, 2000);
    pkt.spoiler  = (uint16_t)map(rawSpoil, 0, 4095, 1000, 2000);
    pkt.flags    = (swArm ? 0x01 : 0) | (swGear ? 0x02 : 0) | (swGyro ? 0x04 : 0);
    pkt.seq      = ++pktSeq;
    pkt.reserved = 0;
    pkt.crc8     = calcCrc8(reinterpret_cast<uint8_t*>(&pkt), offsetof(RcCommandPacket, crc8));

    bool ok = radio.write(&pkt, sizeof(pkt));
    if (ok && radio.isAckPayloadAvailable()) {
      radio.read(&rxAck, sizeof(rxAck));
      lastAckMs = nowMs;
      linkOk = true;
    } else if (nowMs - lastAckMs > 500) {
      linkOk = false;
    }

    // Beep alarm jika pesawat kirim status baterai lemah (bit2)
    bool lowBatt = linkOk && ((rxAck.status & 0x04) != 0);
    if (lowBatt && ((nowMs / 400) % 2 == 0)) {
      digitalWrite(PIN_BUZZER, HIGH);
    } else {
      digitalWrite(PIN_BUZZER, LOW);
    }

    // 2) Update layar OLED Telemetry (10 Hz)
    if (oledOk && (nowMs - lastOledMs >= 100)) {
      lastOledMs = nowMs;
      float txVbat = readAdcOversampled(PIN_TX_VBAT) * (3.3f / 4095.0f) * 2.0f;
      int flapDeg  = map(pkt.flap, 1000, 2000, 0, 40);
      int spoilDeg = map(pkt.spoiler, 1000, 2000, 0, 45);
      bool armed   = linkOk && ((rxAck.status & 0x01) != 0);

      oled.clearDisplay();
      oled.setCursor(0, 0);
      oled.printf("TwinJet40 TX %s\n", linkOk ? "LINK OK" : "NO LINK");
      oled.drawFastHLine(0, 10, 128, SSD1306_WHITE);

      oled.setCursor(0, 14);
      oled.printf("AC 3S : %.2f V\n", rxAck.vbat_mv / 1000.0f);
      oled.printf("TX BAT: %.2f V\n", txVbat);
      oled.printf("STATE : %s\n", armed ? "ARMED!" : "SAFE");
      oled.printf("THR:%3d%%  GEAR:%s\n", map(pkt.throttle, 1000, 2000, 0, 100), swGear ? "DN" : "UP");
      oled.printf("FLP:%2d°  SPL:%2d°\n", flapDeg, spoilDeg);
      oled.printf("GYRO  : %s\n", swGyro ? "STAB ON" : "MANUAL");
      oled.display();
    }
  }
}
`;

export const MainboardSchematicView: React.FC<{ lang: Language }> = ({ lang }) => (
  <div className="space-y-4">
    {/* Dark Engineering Schematic Card */}
    <div className="bg-[#0b1220] text-slate-100 border border-slate-800 rounded-xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-sky-400" />
            {lang === 'id'
              ? 'Skema Mainboard Pesawat · TJ40-FCU v1.0 (STM32F405RGT6)'
              : 'Aircraft Mainboard Schematic · TJ40-FCU v1.0 (STM32F405RGT6)'}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5 font-mono-tabular">
            ARM Cortex-M4F 168 MHz · 12× Hardware 50 Hz PWM · SPI2 RF24/ELRS · I2C1 IMU · 3S Power Bus + 5V/5A UBEC + 3.3V LDO
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-tabular">
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-red-500 inline-block" /> +11.1V</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-amber-400 inline-block" /> +5V Bus</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-violet-400 inline-block" /> +3.3V</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-orange-400 inline-block" /> PWM</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-cyan-400 inline-block" /> SPI/I2C</span>
        </div>
      </div>

      <svg viewBox="0 0 960 520" className="w-full h-auto bg-[#0f172a] rounded-lg border border-slate-800">
        <defs>
          <pattern id="mbgrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="960" height="520" fill="url(#mbgrid)" />

        {/* === POWER RAIL (TOP LEFT -> CENTER) === */}
        <line x1="175" y1="68" x2="210" y2="68" stroke="#ef4444" strokeWidth="3" />
        <line x1="395" y1="68" x2="435" y2="68" stroke="#f59e0b" strokeWidth="2.6" />
        <line x1="595" y1="68" x2="640" y2="68" stroke="#a78bfa" strokeWidth="2.2" />
        {/* +3.3V down to MCU & RF/IMU */}
        <path d="M 720 106 L 720 130 L 480 130 L 480 160" fill="none" stroke="#a78bfa" strokeWidth="1.8" strokeDasharray="4 2" />
        {/* +5V down to Servo Header Bus */}
        <path d="M 515 106 L 515 120 L 925 120 L 925 462 L 660 462" fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="6 3" />

        {/* 3S LiPo XT60 + Protection */}
        <rect x="20" y="30" width="155" height="76" rx="6" fill="#111a2e" stroke="#facc15" strokeWidth="1.8" />
        <text x="97" y="51" fill="#facc15" fontSize="10.5" fontWeight="700" textAnchor="middle">3S LiPo XT60</text>
        <text x="97" y="67" fill="#e2e8f0" fontSize="9" fontFamily="monospace" textAnchor="middle">11.1–12.6 V · 16 AWG</text>
        <text x="97" y="82" fill="#fca5a5" fontSize="8.5" fontFamily="monospace" textAnchor="middle">TVS SMBJ15A + Polarity</text>
        <text x="97" y="96" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="middle">→ Dual 25A ESC IN</text>

        {/* Voltage Divider & Current Sensor */}
        <rect x="210" y="30" width="185" height="76" rx="6" fill="#111a2e" stroke="#ef4444" strokeWidth="1.5" />
        <text x="302" y="50" fill="#fca5a5" fontSize="10" fontWeight="700" textAnchor="middle">5 V / 5 A UBEC (Buck)</text>
        <text x="302" y="66" fill="#e2e8f0" fontSize="8.8" fontFamily="monospace" textAnchor="middle">Step-Down Switcher</text>
        <text x="302" y="80" fill="#f59e0b" fontSize="8.4" fontFamily="monospace" textAnchor="middle">1000µF Low-ESR Servo Cap</text>
        <text x="302" y="94" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="middle">V-Div: 10kΩ/2.2kΩ → PC0</text>

        {/* Servo 5V Star Rail Filter */}
        <rect x="435" y="30" width="160" height="76" rx="6" fill="#111a2e" stroke="#f59e0b" strokeWidth="1.5" />
        <text x="515" y="51" fill="#fbbf24" fontSize="10" fontWeight="700" textAnchor="middle">5V SERVO BUS</text>
        <text x="515" y="67" fill="#e2e8f0" fontSize="8.8" fontFamily="monospace" textAnchor="middle">9× Servo + 3× Retract</text>
        <text x="515" y="82" fill="#94a3b8" fontSize="8.3" fontFamily="monospace" textAnchor="middle">Schottky Backfeed Guard</text>
        <text x="515" y="96" fill="#f59e0b" fontSize="8" fontFamily="monospace" textAnchor="middle">Putus Kabel Merah ESC!</text>

        {/* 3.3V Clean LDO */}
        <rect x="640" y="30" width="165" height="76" rx="6" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="1.5" />
        <text x="722" y="51" fill="#c4b5fd" fontSize="10" fontWeight="700" textAnchor="middle">3.3 V / 1 A LDO</text>
        <text x="722" y="67" fill="#e2e8f0" fontSize="8.8" fontFamily="monospace" textAnchor="middle">AP2112K / AMS1117-3.3</text>
        <text x="722" y="82" fill="#c4b5fd" fontSize="8.3" fontFamily="monospace" textAnchor="middle">MCU + IMU + RF24 Only</text>
        <text x="722" y="96" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="middle">10µF + 100nF Ceramic</text>

        {/* SWD + USB-C Flash */}
        <rect x="820" y="30" width="120" height="76" rx="6" fill="#111a2e" stroke="#64748b" strokeWidth="1.4" />
        <text x="880" y="51" fill="#cbd5e1" fontSize="9.8" fontWeight="700" textAnchor="middle">SWD / USB-C</text>
        <text x="880" y="68" fill="#94a3b8" fontSize="8.3" fontFamily="monospace" textAnchor="middle">PA13 SWDIO</text>
        <text x="880" y="81" fill="#94a3b8" fontSize="8.3" fontFamily="monospace" textAnchor="middle">PA14 SWCLK</text>
        <text x="880" y="94" fill="#94a3b8" fontSize="8.3" fontFamily="monospace" textAnchor="middle">BOOT0 Flash</text>

        {/* === LEFT PERIPHERALS === */}
        {/* NRF24L01+ PA/LNA */}
        <rect x="20" y="160" width="235" height="96" rx="6" fill="#082f49" stroke="#38bdf8" strokeWidth="1.6" />
        <text x="137" y="181" fill="#7dd3fc" fontSize="10.5" fontWeight="700" textAnchor="middle">NRF24L01+ PA/LNA (SPI2)</text>
        <text x="34" y="200" fill="#e0f2fe" fontSize="8.7" fontFamily="monospace">CE  → PC4   | CSN  → PB12</text>
        <text x="34" y="215" fill="#e0f2fe" fontSize="8.7" fontFamily="monospace">SCK → PB13  | MISO → PB14</text>
        <text x="34" y="230" fill="#e0f2fe" fontSize="8.7" fontFamily="monospace">MOSI→ PB15  | +3.3V Dedicated</text>
        <text x="34" y="245" fill="#fbbf24" fontSize="8" fontFamily="monospace">Alt: ELRS Nano RX via UART6 (PC6/7)</text>

        {/* IMU 6-Axis */}
        <rect x="20" y="280" width="235" height="86" rx="6" fill="#052e16" stroke="#22c55e" strokeWidth="1.6" />
        <text x="137" y="301" fill="#86efac" fontSize="10.5" fontWeight="700" textAnchor="middle">IMU MPU-6050 / ICM-42688</text>
        <text x="34" y="320" fill="#dcfce7" fontSize="8.7" fontFamily="monospace">SCL → PB8 (I2C1 400 kHz)</text>
        <text x="34" y="335" fill="#dcfce7" fontSize="8.7" fontFamily="monospace">SDA → PB9 (4.7kΩ Pull-up)</text>
        <text x="34" y="350" fill="#86efac" fontSize="8.2" fontFamily="monospace">Alt: BMP280 Baro (0x76) share I2C1</text>

        {/* Buzzer, LED & Battery ADC */}
        <rect x="20" y="390" width="235" height="96" rx="6" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1.5" />
        <text x="137" y="411" fill="#a5b4fc" fontSize="10.5" fontWeight="700" textAnchor="middle">ADC &amp; INDIKATOR STATUS</text>
        <text x="34" y="430" fill="#e0e7ff" fontSize="8.7" fontFamily="monospace">PC0 ← VBAT_ADC (10k / 2.2k)</text>
        <text x="34" y="445" fill="#e0e7ff" fontSize="8.7" fontFamily="monospace">PC1 ← IBAT_ADC (Shunt/INA219)</text>
        <text x="34" y="460" fill="#e0e7ff" fontSize="8.7" fontFamily="monospace">PC14 → Buzzer 3.3V (via NPN)</text>
        <text x="34" y="475" fill="#e0e7ff" fontSize="8.7" fontFamily="monospace">PC13 → Status LED (Active LOW)</text>

        {/* Signal Lines Left -> MCU */}
        <line x1="255" y1="208" x2="345" y2="208" stroke="#38bdf8" strokeWidth="2.2" />
        <line x1="255" y1="323" x2="345" y2="323" stroke="#22c55e" strokeWidth="2.2" />
        <line x1="255" y1="436" x2="345" y2="436" stroke="#818cf8" strokeWidth="2" />

        {/* === CENTRAL MCU: STM32F405RGT6 === */}
        <rect x="345" y="160" width="265" height="326" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.4" />
        <rect x="345" y="160" width="265" height="44" rx="10" fill="#1e3a8a" />
        <text x="477" y="180" fill="#ffffff" fontSize="13" fontWeight="800" textAnchor="middle">STM32F405RGT6</text>
        <text x="477" y="196" fill="#bfdbfe" fontSize="8.8" fontFamily="monospace" textAnchor="middle">LQFP-64 · 168 MHz · FPU · 1MB Flash</text>

        {/* Pin columns inside MCU */}
        <g fontSize="8.6" fontFamily="monospace" fill="#e2e8f0">
          <text x="358" y="226" fill="#7dd3fc">PC4  RF_CE</text>
          <text x="358" y="242" fill="#7dd3fc">PB12 RF_CSN</text>
          <text x="358" y="258" fill="#7dd3fc">PB13–15 SPI2</text>
          <text x="358" y="294" fill="#86efac">PB8  I2C1_SCL</text>
          <text x="358" y="310" fill="#86efac">PB9  I2C1_SDA</text>
          <text x="358" y="346" fill="#94a3b8">HSE  8 MHz XTAL</text>
          <text x="358" y="362" fill="#94a3b8">VBAT 3.3V + Cap</text>
          <text x="358" y="398" fill="#a5b4fc">PC0  VBAT_ADC</text>
          <text x="358" y="414" fill="#a5b4fc">PC1  IBAT_ADC</text>
          <text x="358" y="430" fill="#a5b4fc">PC13 LED_STAT</text>
          <text x="358" y="446" fill="#a5b4fc">PC14 BUZZER</text>

          <text x="598" y="224" textAnchor="end" fill="#fdba74">PA8  TIM1_CH1</text>
          <text x="598" y="246" textAnchor="end" fill="#fdba74">PA9  TIM1_CH2</text>
          <text x="598" y="268" textAnchor="end" fill="#fdba74">PA10 TIM1_CH3</text>
          <text x="598" y="290" textAnchor="end" fill="#fdba74">PA11 TIM1_CH4</text>
          <text x="598" y="312" textAnchor="end" fill="#fdba74">PA0  TIM2_CH1</text>
          <text x="598" y="334" textAnchor="end" fill="#fdba74">PA1  TIM2_CH2</text>
          <text x="598" y="356" textAnchor="end" fill="#fdba74">PA2  TIM2_CH3</text>
          <text x="598" y="378" textAnchor="end" fill="#fdba74">PA3  TIM2_CH4</text>
          <text x="598" y="400" textAnchor="end" fill="#fdba74">PB4  TIM3_CH1</text>
          <text x="598" y="422" textAnchor="end" fill="#fdba74">PB5  TIM3_CH2</text>
          <text x="598" y="444" textAnchor="end" fill="#fdba74">PB0  TIM3_CH3</text>
          <text x="598" y="466" textAnchor="end" fill="#fdba74">PB6  TIM4_CH1</text>
        </g>

        {/* === RIGHT OUTPUT HEADERS (J1–J12) === */}
        {[
          { y: 211, j: 'J1',  label: 'ESC_L 25A (CH3 · No +5V!)', col: '#38bdf8' },
          { y: 233, j: 'J2',  label: 'ESC_R 25A (CH3 · No +5V!)', col: '#38bdf8' },
          { y: 255, j: 'J3',  label: 'AIL_L 5g Servo (CH1)', col: '#f59e0b' },
          { y: 277, j: 'J4',  label: 'AIL_R 5g Servo (CH1)', col: '#f59e0b' },
          { y: 299, j: 'J5',  label: 'ELEV 5g Servo (CH2)', col: '#fbbf24' },
          { y: 321, j: 'J6',  label: 'RUDD 5g Servo (CH4)', col: '#fbbf24' },
          { y: 343, j: 'J7',  label: 'FLAP_L 5g Servo (CH5)', col: '#34d399' },
          { y: 365, j: 'J8',  label: 'FLAP_R 5g Rev (CH5)', col: '#34d399' },
          { y: 387, j: 'J9',  label: 'SPOIL_L 5g Servo (CH6)', col: '#fb7185' },
          { y: 409, j: 'J10', label: 'SPOIL_R 5g Rev (CH6)', col: '#fb7185' },
          { y: 431, j: 'J11', label: 'RETRACT ×3 Y-Bus (CH7)', col: '#c084fc' },
          { y: 453, j: 'J12', label: 'NWS Steer 5g (Mix RUD)', col: '#c084fc' },
        ].map((out) => (
          <g key={out.j}>
            <line x1="610" y1={out.y + 9} x2="660" y2={out.y + 9} stroke="#f97316" strokeWidth="1.7" />
            <rect x="660" y={out.y} width="248" height="19" rx="3" fill="#111a2e" stroke={out.col} strokeWidth="1.1" />
            <text x="668" y={out.y + 13} fill={out.col} fontSize="8.3" fontWeight="700" fontFamily="monospace">{out.j}</text>
            <text x="694" y={out.y + 13} fill="#e2e8f0" fontSize="8.4" fontFamily="monospace">{out.label}</text>
          </g>
        ))}

        {/* Footer note */}
        <text x="480" y="506" fill="#94a3b8" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Rekomendasi PCB: 2-Layer 1.6 mm FR4 · Tembaga 2 oz untuk jalur 5 V / GND · Ground Plane penuh (Star Ground) · Ukuran ≈ 36 × 36 mm
        </text>
      </svg>
    </div>

    {/* BOM & Design Specs */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-900">
          {lang === 'id' ? 'Daftar Komponen Utama (BOM Mainboard)' : 'Mainboard Bill of Materials (BOM)'}
        </div>
        <table className="w-full text-[11px] text-left">
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {[
              ['MCU Utama', 'STM32F405RGT6 (LQFP-64) + Kristal HSE 8 MHz'],
              ['Regulator Daya', 'UBEC Switching 5 V / 5 A + LDO AP2112K-3.3 / AMS1117-3.3'],
              ['Proteksi & Filter', 'TVS SMBJ15A, Kapasitor 1000 µF Low-ESR, 10 µF + 100 nF'],
              ['Sensor Stabilizer', 'MPU-6050 (I2C) atau ICM-42688-P + opsional BMP280'],
              ['Modul Radio RX', 'NRF24L01+ PA/LNA (2.4 GHz) atau ELRS 2.4 GHz Nano RX'],
              ['Header Output', '12× Pin Header 3-pin Male 2.54 mm (J1–J12: SIG / +5V / GND)'],
              ['Sensor Tegangan', 'Resistor Divider 10 kΩ (1%) + 2.2 kΩ (1%) ke PC0'],
            ].map(([k, v]) => (
              <tr key={k}>
                <td className="px-3.5 py-2 font-semibold text-slate-900 whitespace-nowrap">{k}</td>
                <td className="px-3.5 py-2 font-mono-tabular text-[10.5px]">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-[11px] text-amber-950 space-y-2">
        <div className="font-bold text-xs">
          {lang === 'id' ? 'Kenapa STM32F405 & Catatan Penting PCB:' : 'Why STM32F405 & Critical PCB Notes:'}
        </div>
        <ul className="list-disc pl-4 space-y-1 leading-relaxed">
          <li>
            {lang === 'id'
              ? 'Timer hardware presisi (zero jitter Wi-Fi/BLE) sehingga 12 kanal PWM 50 Hz tetap stabil saat membaca IMU 250 Hz & radio.'
              : 'Dedicated hardware timers give jitter-free 50 Hz PWM across all 12 outputs alongside 250 Hz IMU & RF tasks.'}
          </li>
          <li>
            {lang === 'id'
              ? 'Bisa langsung pakai PCB open-source (mis. board STM32F405 FC + PDB) atau cetak PCB sendiri ukuran 36×36 mm (lubang mounting 30.5×30.5 mm).'
              : 'Can be built on a custom 36×36 mm PCB (30.5×30.5 mm mounting pattern) or adapted from standard STM32F405 FC boards.'}
          </li>
          <li>
            {lang === 'id'
              ? 'Wajib lepas kabel merah (+5 V) pada konektor sinyal kedua ESC 25 A agar tidak bertabrakan dengan UBEC 5 V eksternal.'
              : 'Always remove the red (+5 V) wire from both 25 A ESC signal plugs to avoid backfeeding the external 5 V UBEC.'}
          </li>
          <li>
            {lang === 'id'
              ? 'Pasang kapasitor 1000 µF Low-ESR di rel 5 V servo dan 10 µF langsung di kaki VCC–GND modul NRF24L01+ agar radio tidak drop saat transmit.'
              : 'Place a 1000 µF Low-ESR capacitor on the 5 V servo rail and 10 µF right across NRF24L01+ VCC–GND to prevent RF brownouts.'}
          </li>
        </ul>
      </div>
    </div>
  </div>
);

export const RemoteTxSchematicView: React.FC<{ lang: Language }> = ({ lang }) => (
  <div className="space-y-4">
    <div className="bg-[#0b1220] text-slate-100 border border-slate-800 rounded-xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400" />
            {lang === 'id'
              ? 'Skema Remote Control (Transmitter) · TJ40-TX v1.0 (ESP32-S3)'
              : 'Remote Control Transmitter Schematic · TJ40-TX v1.0 (ESP32-S3)'}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5 font-mono-tabular">
            Dual-Core 240 MHz · 6× 12-bit ADC1 · 3× Switch Safety/Gear/Gyro · OLED Telemetry · NRF24L01+ PA/LNA (50 Hz + ACK)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-tabular">
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-amber-400 inline-block" /> ADC Analog</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-emerald-400 inline-block" /> Digital SW</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-cyan-400 inline-block" /> SPI / I2C</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-red-500 inline-block" /> Power</span>
        </div>
      </div>

      <svg viewBox="0 0 960 470" className="w-full h-auto bg-[#0f172a] rounded-lg border border-slate-800">
        <defs>
          <pattern id="txgrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="960" height="470" fill="url(#txgrid)" />

        {/* === LEFT INPUTS: GIMBALS, POTS, SWITCHES === */}
        {/* Gimbal Kiri (Mode 2: Thr / Yaw) */}
        <rect x="20" y="34" width="225" height="92" rx="6" fill="#111a2e" stroke="#f59e0b" strokeWidth="1.6" />
        <text x="132" y="55" fill="#fbbf24" fontSize="10.2" fontWeight="700" textAnchor="middle">GIMBAL KIRI (MODE 2)</text>
        <text x="34" y="75" fill="#fef3c7" fontSize="8.7" fontFamily="monospace">THR (Y) → GPIO1 (ADC1_CH0)</text>
        <text x="34" y="92" fill="#fef3c7" fontSize="8.7" fontFamily="monospace">YAW (X) → GPIO2 (ADC1_CH1)</text>
        <text x="34" y="110" fill="#94a3b8" fontSize="8" fontFamily="monospace">VCC 3.3V · Hall / Pot 10kΩ</text>

        {/* Gimbal Kanan (Mode 2: Pitch / Roll) */}
        <rect x="20" y="144" width="225" height="92" rx="6" fill="#111a2e" stroke="#f59e0b" strokeWidth="1.6" />
        <text x="132" y="165" fill="#fbbf24" fontSize="10.2" fontWeight="700" textAnchor="middle">GIMBAL KANAN (MODE 2)</text>
        <text x="34" y="185" fill="#fef3c7" fontSize="8.7" fontFamily="monospace">PITCH (Y) → GPIO3 (ADC1_CH2)</text>
        <text x="34" y="202" fill="#fef3c7" fontSize="8.7" fontFamily="monospace">ROLL  (X) → GPIO4 (ADC1_CH3)</text>
        <text x="34" y="220" fill="#94a3b8" fontSize="8" fontFamily="monospace">Expo +30% Roll · +25% Pitch</text>

        {/* Flap & Spoiler Pots */}
        <rect x="20" y="254" width="225" height="78" rx="6" fill="#111a2e" stroke="#f59e0b" strokeWidth="1.4" />
        <text x="132" y="275" fill="#fbbf24" fontSize="10" fontWeight="700" textAnchor="middle">POT FLAP &amp; SPOILER</text>
        <text x="34" y="295" fill="#fef3c7" fontSize="8.7" fontFamily="monospace">FLAP 0–40°   → GPIO5 (ADC1)</text>
        <text x="34" y="312" fill="#fef3c7" fontSize="8.7" fontFamily="monospace">SPOILER 0–45°→ GPIO6 (ADC1)</text>

        {/* Toggle Switches */}
        <rect x="20" y="350" width="225" height="92" rx="6" fill="#052e16" stroke="#22c55e" strokeWidth="1.5" />
        <text x="132" y="371" fill="#86efac" fontSize="10" fontWeight="700" textAnchor="middle">SAKELAR TOGGLE (PULLUP)</text>
        <text x="34" y="391" fill="#dcfce7" fontSize="8.7" fontFamily="monospace">SW_ARM  (Kill) → GPIO7 (GND)</text>
        <text x="34" y="408" fill="#dcfce7" fontSize="8.7" fontFamily="monospace">SW_GEAR (DN/UP)→ GPIO8 (GND)</text>
        <text x="34" y="425" fill="#dcfce7" fontSize="8.7" fontFamily="monospace">SW_GYRO (STAB) → GPIO9 (GND)</text>

        {/* Lines Left -> MCU */}
        <line x1="245" y1="80"  x2="345" y2="115" stroke="#f59e0b" strokeWidth="2" />
        <line x1="245" y1="190" x2="345" y2="180" stroke="#f59e0b" strokeWidth="2" />
        <line x1="245" y1="293" x2="345" y2="255" stroke="#f59e0b" strokeWidth="2" />
        <line x1="245" y1="396" x2="345" y2="345" stroke="#22c55e" strokeWidth="2" />

        {/* === CENTRAL MCU: ESP32-S3-WROOM-1 === */}
        <rect x="345" y="46" width="265" height="390" rx="10" fill="#0f172a" stroke="#10b981" strokeWidth="2.4" />
        <rect x="345" y="46" width="265" height="48" rx="10" fill="#065f46" />
        <text x="477" y="68" fill="#ffffff" fontSize="13" fontWeight="800" textAnchor="middle">ESP32-S3-WROOM-1</text>
        <text x="477" y="84" fill="#a7f3d0" fontSize="8.8" fontFamily="monospace" textAnchor="middle">Dual-Core 240 MHz · USB-C · 12-bit ADC</text>

        <g fontSize="8.7" fontFamily="monospace" fill="#e2e8f0">
          <text x="358" y="122" fill="#fcd34d">GPIO1  JOY_THR</text>
          <text x="358" y="146" fill="#fcd34d">GPIO2  JOY_YAW</text>
          <text x="358" y="176" fill="#fcd34d">GPIO3  JOY_PITCH</text>
          <text x="358" y="200" fill="#fcd34d">GPIO4  JOY_ROLL</text>
          <text x="358" y="242" fill="#fcd34d">GPIO5  POT_FLAP</text>
          <text x="358" y="266" fill="#fcd34d">GPIO6  POT_SPOIL</text>
          <text x="358" y="314" fill="#86efac">GPIO7  SW_ARM</text>
          <text x="358" y="338" fill="#86efac">GPIO8  SW_GEAR</text>
          <text x="358" y="362" fill="#86efac">GPIO9  SW_GYRO</text>
          <text x="358" y="408" fill="#a5b4fc">GPIO19/20 USB D-/D+</text>

          <text x="597" y="122" textAnchor="end" fill="#7dd3fc">GPIO10 OLED_SDA</text>
          <text x="597" y="146" textAnchor="end" fill="#7dd3fc">GPIO11 OLED_SCL</text>
          <text x="597" y="210" textAnchor="end" fill="#38bdf8">GPIO12 RF_SCK</text>
          <text x="597" y="232" textAnchor="end" fill="#38bdf8">GPIO13 RF_MISO</text>
          <text x="597" y="254" textAnchor="end" fill="#38bdf8">GPIO14 RF_MOSI</text>
          <text x="597" y="276" textAnchor="end" fill="#38bdf8">GPIO17 RF_CSN</text>
          <text x="597" y="298" textAnchor="end" fill="#38bdf8">GPIO18 RF_CE</text>
          <text x="597" y="352" textAnchor="end" fill="#fda4af">GPIO15 BUZZER</text>
          <text x="597" y="376" textAnchor="end" fill="#fca5a5">GPIO16 TX_VBAT</text>
        </g>

        {/* === RIGHT PERIPHERALS === */}
        {/* Power: 1S/2S 18650 + TP4056 + LDO */}
        <rect x="695" y="22" width="245" height="68" rx="6" fill="#450a0a" stroke="#ef4444" strokeWidth="1.5" />
        <text x="817" y="42" fill="#fca5a5" fontSize="9.8" fontWeight="700" textAnchor="middle">BATERAI 18650 + TP4056 USB-C</text>
        <text x="817" y="58" fill="#fecaca" fontSize="8.4" fontFamily="monospace" textAnchor="middle">3.7 V Li-Ion → Buck/LDO 3.3V (1A)</text>
        <text x="817" y="73" fill="#fca5a5" fontSize="8" fontFamily="monospace" textAnchor="middle">Divider 100k/100k → GPIO16</text>

        {/* OLED Display */}
        <rect x="695" y="106" width="245" height="72" rx="6" fill="#082f49" stroke="#38bdf8" strokeWidth="1.6" />
        <text x="817" y="127" fill="#7dd3fc" fontSize="10" fontWeight="700" textAnchor="middle">OLED 1.3&quot; / 0.96&quot; (I2C 0x3C)</text>
        <text x="710" y="147" fill="#e0f2fe" fontSize="8.5" fontFamily="monospace">SDA → GPIO10 | SCL → GPIO11</text>
        <text x="710" y="164" fill="#94a3b8" fontSize="8" fontFamily="monospace">Live: AC VBAT, Link, ARM, Flap/Gear</text>

        {/* NRF24L01+ PA/LNA */}
        <rect x="695" y="196" width="245" height="122" rx="6" fill="#082f49" stroke="#0ea5e9" strokeWidth="1.8" />
        <text x="817" y="218" fill="#38bdf8" fontSize="10.2" fontWeight="700" textAnchor="middle">NRF24L01+ PA/LNA (2.4 GHz)</text>
        <text x="710" y="238" fill="#e0f2fe" fontSize="8.5" fontFamily="monospace">SCK→12 | MISO→13 | MOSI→14</text>
        <text x="710" y="255" fill="#e0f2fe" fontSize="8.5" fontFamily="monospace">CSN→17 | CE  →18 | Ant. SMA</text>
        <text x="710" y="274" fill="#fbbf24" fontSize="8.1" fontFamily="monospace">Wajib LDO 3.3V terpisah + 10µF!</text>
        <text x="710" y="290" fill="#94a3b8" fontSize="8" fontFamily="monospace">250 kbps · Ch 108 · 50 Hz + ACK</text>
        <text x="710" y="305" fill="#7dd3fc" fontSize="8" fontFamily="monospace">Alt: ELRS TX Module (UART CRSF)</text>

        {/* Buzzer & USB-C Sim */}
        <rect x="695" y="336" width="245" height="100" rx="6" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1.4" />
        <text x="817" y="357" fill="#a5b4fc" fontSize="10" fontWeight="700" textAnchor="middle">ALARM &amp; SIMULATOR USB-C</text>
        <text x="710" y="378" fill="#e0e7ff" fontSize="8.5" fontFamily="monospace">GPIO15 → Active Buzzer (Alarm)</text>
        <text x="710" y="395" fill="#e0e7ff" fontSize="8.5" fontFamily="monospace">USB-C  → Flash Firmware &amp; HID</text>
        <text x="710" y="412" fill="#94a3b8" fontSize="8" fontFamily="monospace">Safety Lock: Boot block jika THR&gt;8%</text>

        {/* Lines MCU -> Right */}
        <line x1="610" y1="138" x2="695" y2="138" stroke="#38bdf8" strokeWidth="2.2" />
        <line x1="610" y1="254" x2="695" y2="254" stroke="#0ea5e9" strokeWidth="2.2" />
        <line x1="610" y1="364" x2="695" y2="364" stroke="#818cf8" strokeWidth="2" />
        <path d="M 695 56 L 645 56 L 645 200 L 695 200" fill="none" stroke="#ef4444" strokeWidth="1.6" strokeDasharray="4 2" />

        <text x="480" y="458" fill="#94a3b8" fontSize="9" fontFamily="monospace" textAnchor="middle">
          ADC1 dipilih khusus karena bebas konflik radio · Daya TX ≈ 180 mA puncak · Estimasi baterai 18650 (2500 mAh) ≈ 12+ jam
        </text>
      </svg>
    </div>

    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-[11px] text-emerald-950 space-y-1.5">
      <div className="font-bold text-xs">
        {lang === 'id' ? 'Tips Perakitan & Upgrade Jarak Jauh (Opsi ELRS):' : 'Build Tips & Long-Range Upgrade (ELRS Option):'}
      </div>
      <p>
        {lang === 'id'
          ? 'Untuk prototipe hemat & mudah dipelajari, gunakan modul NRF24L01+ PA/LNA (jarak ±300–800 m LOS dengan antena eksternal & regulator 3.3 V terpisah). Untuk jarak lebih jauh (>2 km) dan latency super rendah, ganti jalur radio dengan ExpressLRS (ELRS) 2.4 GHz TX/RX menggunakan protokol UART CRSF — cukup ubah bagian driver radio di firmware tanpa mengubah gimbal maupun kontrol pesawat.'
          : 'For an affordable prototype, use NRF24L01+ PA/LNA modules (~300–800 m LOS with external antenna & dedicated 3.3 V regulator). For longer range (>2 km) and ultra-low latency, swap the RF link for ExpressLRS (ELRS) 2.4 GHz TX/RX over UART CRSF — all gimbal, OLED, and mixing logic stays the same.'}
      </p>
    </div>
  </div>
);

export const FirmwareCodePanel: React.FC<{ lang: Language }> = ({ lang }) => {
  const [activeFile, setActiveFile] = useState<'mainboard' | 'remote'>('mainboard');
  const [copied, setCopied] = useState(false);

  const fileMeta =
    activeFile === 'mainboard'
      ? {
          filename: 'TJ40_Mainboard_STM32F405.ino',
          code: MAINBOARD_FIRMWARE_CODE,
          badge: 'STM32F405RGT6 · Arduino / PlatformIO',
          libs: 'RF24 · Adafruit MPU6050 · Servo',
        }
      : {
          filename: 'TJ40_RemoteTX_ESP32S3.ino',
          code: REMOTE_TX_FIRMWARE_CODE,
          badge: 'ESP32-S3-WROOM-1 · Arduino / PlatformIO',
          libs: 'RF24 · Adafruit GFX · Adafruit SSD1306',
        };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fileMeta.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([fileMeta.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileMeta.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* File Switcher + Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveFile('mainboard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer flex items-center gap-1.5 ${
              activeFile === 'mainboard'
                ? 'bg-sky-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Mainboard (STM32F405)
          </button>
          <button
            onClick={() => setActiveFile('remote')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer flex items-center gap-1.5 ${
              activeFile === 'remote'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Remote TX (ESP32-S3)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline text-[10.5px] font-mono-tabular text-slate-500">
            Libs: {fileMeta.libs}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin Kode' : 'Copy Code')}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Unduh .ino' : 'Download .ino'}
          </button>
        </div>
      </div>

      {/* Code Block */}
      <div className="bg-[#0b1220] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono-tabular">
          <span className="flex items-center gap-1.5 text-sky-300 font-semibold">
            <Code2 className="w-3.5 h-3.5" />
            {fileMeta.filename}
          </span>
          <span className="text-slate-400">{fileMeta.badge}</span>
        </div>
        <pre className="p-4 text-[11px] leading-relaxed font-mono-tabular text-slate-100 overflow-x-auto max-h-[540px] overflow-y-auto">
          <code>{fileMeta.code}</code>
        </pre>
      </div>

      {/* Safety Checklist */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 text-[11px] text-amber-950">
        <span className="font-bold">
          {lang === 'id' ? 'Uji Meja (Bench Test) Sebelum Terbang:' : 'Mandatory Bench Test Before Flight:'}
        </span>{' '}
        {lang === 'id'
          ? 'Kalibrasi ESC terlebih dulu tanpa rotor/prop, pastikan arah defleksi Aileron/Elevator/Rudder/Flap/Spoiler (balik tanda di firmware bila mirror terbalik), uji failsafe (matikan Remote TX → motor harus berhenti < 0.5 detik), serta pastikan sakelar ARM selalu di posisi SAFE saat menyalakan baterai.'
          : 'Calibrate ESC endpoints with rotors removed/clear, verify surface directions (flip mirror signs in firmware if reversed), test failsafe (power off TX → motors must cut within 0.5 s), and verify the ARM switch is SAFE before plugging in the flight battery.'}
      </div>
    </div>
  );
};
