// presentation-simulator.js
//
// Live demo driver for the Identa Smart Campus platform.
// It fakes real-world activity (BLE beacons, library scans, canteen taps)
// so every dashboard page shows live data during your presentation.
//
// Usage:
//   node presentation-simulator.js
//   API_URL=https://smart-campus-backend-1c6p.onrender.com node presentation-simulator.js
//
// Env:
//   API_URL  Base URL of the backend (default: http://localhost:5000)

const API_URL = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');

const BATCH = '2024-28';
const DIVISION = 'CSE A-1';
const SUBJECT = 'DSA';
const ROOM = '104';

const BOOK_UIDS = ['BOOK-1001', 'BOOK-1002', 'BOOK-1003', 'BOOK-1004', 'BOOK-1005', 'BOOK-1006'];
const MAX_CARDS = 10;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const log = (msg) => console.log(msg);

async function api(method, path, body) {
    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    const text = await res.text();
    let data;
    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (!res.ok) {
        throw new Error(`${method} ${path} -> ${res.status} ${text}`);
    }

    return data;
}

async function waitForBackend(maxWaitMs = 90000) {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
        try {
            const res = await fetch(`${API_URL}/health`);
            if (res.ok) return true;
        } catch {
            // not awake yet
        }
        process.stdout.write('.');
        await sleep(3000);
    }
    return false;
}

async function seedDemoData() {
    try {
        const books = await api('POST', '/api/library/seed-demo-data');
        log(`📚 ${books.message}`);
    } catch (err) {
        log(`⚠️  Book seed skipped: ${err.message}`);
    }

    try {
        const cards = await api('POST', `/api/nfc/seed-cards?limit=${MAX_CARDS}`);
        log(`💳 ${cards.message}`);
    } catch (err) {
        log(`⚠️  RFID card seed skipped: ${err.message}`);
    }
}

async function createPastSessions(count, roster) {
    for (let i = 0; i < count; i += 1) {
        const ended = new Date(Date.now() - (i + 1) * 3 * 60 * 60 * 1000);
        const started = new Date(ended.getTime() - 60 * 60 * 1000);

        const session = await api('POST', '/api/session/start', {
            subject: pick(['DBMS', 'OS', 'DSA', 'CN']),
            batch: BATCH,
            division: DIVISION,
            room_no: ROOM,
            start_time: started,
            end_time: ended,
            min_attendance_minutes: 45
        });

        const attendance = roster.map((student) => {
            const roll = Math.random();
            const status = roll > 0.25 ? 'present' : roll > 0.12 ? 'late' : 'absent';
            return { student_id: student.student_id, status, comment: '' };
        });

        await api('POST', '/api/attendance/logs', {
            session_id: session.id,
            subject: session.subject,
            batch: session.batch,
            division: session.division,
            attendance
        });

        log(`📅 Past session saved: ${session.subject} (${attendance.filter((a) => a.status === 'present').length} present)`);
    }

    await api('POST', '/api/session/stop');
}

async function main() {
    log('');
    log('🎬  Identa — Live Campus Demo Simulator');
    log(`    Target API: ${API_URL}`);
    log('    Warming up backend (cold starts can take ~30s)...');

    const awake = await waitForBackend();
    if (!awake) {
        log('\n❌ Backend did not respond. Check the URL and that the service is running.');
        process.exit(1);
    }
    log(' ✅ Backend is awake');

    await seedDemoData();

    const liveSession = await api('POST', '/api/session/start', {
        subject: SUBJECT,
        batch: BATCH,
        division: DIVISION,
        room_no: ROOM,
        start_time: new Date(),
        end_time: new Date(),
        min_attendance_minutes: 45
    });

    let roster = await api('GET', `/api/attendance/session/${liveSession.id}/students`);
    if (!roster.length) {
        log('⚠️  No students found for this batch/division — BLE radar will still work.');
    }

    // Build a couple of completed sessions so Attendance Logs isn't empty.
    await createPastSessions(2, roster);

    // Re-create the live session (createPastSessions ends with stop()).
    const session = await api('POST', '/api/session/start', {
        subject: SUBJECT,
        batch: BATCH,
        division: DIVISION,
        room_no: ROOM,
        start_time: new Date(),
        end_time: new Date(),
        min_attendance_minutes: 45
    });

    roster = await api('GET', `/api/attendance/session/${session.id}/students`);
    const studentIds = roster.map((s) => s.student_id);

    log('');
    log(`🏫 Live session #${session.id}: ${SUBJECT} · ${DIVISION} · Room ${ROOM}`);
    log(`👥 Roster loaded: ${studentIds.length} students`);
    log('▶️  Streaming BLE beacons, library scans and canteen taps...\n');

    const detected = new Set();
    const issuedBooks = new Set();
    let tick = 0;
    let attendanceSaved = false;

    const stream = async () => {
        tick += 1;

        // 1. BLE: ramp up detected students over time, then keep refreshing.
        if (detected.size < studentIds.length) {
            const toAdd = randomInt(1, 2);
            for (let i = 0; i < toAdd && detected.size < studentIds.length; i += 1) {
                detected.add(studentIds[detected.size]);
            }
        }

        const beacons = [...detected].map((student_id) => ({
            student_id,
            rssi: randomInt(-75, -48)
        }));

        if (beacons.length) {
            try {
                await api('POST', '/api/ble/telemetry', {
                    gateway_id: 'ESP32-DEMO',
                    beacons
                });
            } catch (err) {
                log(`⚠️  BLE: ${err.message}`);
            }
        }

        log(`📡 BLE radar: ${detected.size}/${studentIds.length} students detected`);

        // 2. Library: alternate issue / return every few ticks.
        if (tick % 3 === 0) {
            const book = pick(BOOK_UIDS);
            const user = pick(roster.length ? roster : [{ prn: '24070122001' }]);
            try {
                const result = await api('POST', '/api/library/scan', {
                    rfid_uid: book,
                    user_uid: user.prn
                });
                if (issuedBooks.has(book)) {
                    issuedBooks.delete(book);
                } else {
                    issuedBooks.add(book);
                }
                log(`📖 Library ${book}: ${typeof result === 'string' ? result : result.message}`);
            } catch (err) {
                log(`⚠️  Library: ${err.message}`);
            }
        }

        // 3. Canteen: student taps card to pay.
        if (tick % 2 === 0) {
            const cardIndex = randomInt(1, MAX_CARDS);
            const rfid = `RF-${String(cardIndex).padStart(4, '0')}`;
            try {
                const result = await api('POST', '/api/nfc/scan', {
                    rfid_uid: rfid,
                    type: 'CANTEEN_PAYMENT',
                    amount: randomInt(20, 120)
                });
                log(`☕ Canteen: ${result.message}`);
            } catch (err) {
                log(`⚠️  Canteen: ${err.message}`);
            }
        }

        // 4. Once everyone is detected, save attendance so the log appears.
        if (!attendanceSaved && studentIds.length && detected.size === studentIds.length) {
            try {
                const attendance = studentIds.map((student_id) => ({
                    student_id,
                    status: 'present',
                    comment: ''
                }));
                await api('POST', '/api/attendance/save', {
                    session_id: session.id,
                    attendance
                });
                attendanceSaved = true;
                log(`💾 Attendance saved for session #${session.id} (${attendance.length} students)`);
            } catch (err) {
                log(`⚠️  Save attendance: ${err.message}`);
            }
        }
    };

    // eslint-disable-next-line no-constant-condition
    while (true) {
        try {
            await stream();
        } catch (err) {
            log(`⚠️  Loop error: ${err.message}`);
        }
        await sleep(2500);
    }
}

main().catch((err) => {
    log(`\n❌ Simulator failed: ${err.message}`);
    process.exit(1);
});