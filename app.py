import base64
import time
from io import BytesIO

from flask import Flask, render_template
from flask_socketio import SocketIO, emit

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

@app.route("/")
def index():
    return render_template('index.html')

@socketio.on('frame_datachannel')
def handle_frame(data):
    start = time.time()
    image_data = data.get('image', '')
    if ',' in image_data:
        image_data = image_data.split(',', 1)[1]  # remove data:image/jpeg;base64,

    frame_bytes = base64.b64decode(image_data)    # you now have raw JPEG bytes
    frame_size_kb = len(frame_bytes) / 1024
    processing_time_ms = (time.time() - start) * 1000

    emit('feedback_datachannel', {
        'message': 'Frame received on server',
        'frame_size_kb': round(frame_size_kb, 1),
        'processing_time': round(processing_time_ms, 1),
        'timestamp': time.time()
    })

if __name__ == "__main__":
    print("\n================ MINIMAL WEBRTC APP ================")
    print("Serving on http://127.0.0.1:5000")
    print("Open the page and click Start Camera to stream frames.")
    print("Add your own processing inside handle_frame().")
    print("===================================================\n")

    socketio.run(app, debug=True, host='0.0.0.0', port=9000, allow_unsafe_werkzeug=True)
