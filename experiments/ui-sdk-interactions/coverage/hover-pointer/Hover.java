import android.os.SystemClock;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.MotionEvent;

public final class Hover {
    public static void main(String[] args) throws Exception {
        if (args.length < 2) {
            throw new IllegalArgumentException("usage: Hover <mouse|stylus> move,<x>,<y> ...");
        }
        String tool = args[0];
        int source;
        int toolType;
        if (tool.equals("stylus")) {
            source = InputDevice.SOURCE_STYLUS;
            toolType = MotionEvent.TOOL_TYPE_STYLUS;
        } else if (tool.equals("mouse")) {
            source = InputDevice.SOURCE_MOUSE;
            toolType = MotionEvent.TOOL_TYPE_MOUSE;
        } else {
            throw new IllegalArgumentException("unknown tool " + tool);
        }
        Object manager = Class.forName("android.hardware.input.InputManagerGlobal")
                .getMethod("getInstance")
                .invoke(null);
        java.lang.reflect.Method inject = manager.getClass()
                .getMethod("injectInputEvent", InputEvent.class, int.class);
        for (int i = 1; i < args.length; i++) {
            String[] parts = args[i].split(",");
            if (parts.length != 3 || !parts[0].equals("move")) {
                throw new IllegalArgumentException("bad event " + args[i]);
            }
            float x = Float.parseFloat(parts[1]);
            float y = Float.parseFloat(parts[2]);
            long now = SystemClock.uptimeMillis();
            MotionEvent.PointerProperties[] props = new MotionEvent.PointerProperties[] {
                new MotionEvent.PointerProperties()
            };
            props[0].id = 0;
            props[0].toolType = toolType;
            MotionEvent.PointerCoords[] coords = new MotionEvent.PointerCoords[] {
                new MotionEvent.PointerCoords()
            };
            coords[0].x = x;
            coords[0].y = y;
            MotionEvent event = MotionEvent.obtain(now, now, MotionEvent.ACTION_HOVER_MOVE, 1, props, coords,
                    0, 0, 1f, 1f, -1, 0, source, 0);
            MotionEvent.class.getMethod("setDisplayId", int.class).invoke(event, 0);
            boolean result = (Boolean) inject.invoke(manager, event, 2);
            event.recycle();
            System.out.println(tool + " move " + x + "," + y + " -> " + result);
        }
    }
}
