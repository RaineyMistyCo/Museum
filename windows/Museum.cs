using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

// One foreground Museum window, in the user's normal Edge profile.
// Edge handles raw mouse input. This companion only confines the cursor.
static class Museum {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern int GetWindowText(IntPtr window, StringBuilder title, int count);
    delegate bool Visit(IntPtr child, IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, Visit callback, IntPtr data);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern int GetClassName(IntPtr window, StringBuilder name, int count);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
    struct Rect { public int Left, Top, Right, Bottom; }

    static readonly string Token = Guid.NewGuid().ToString("N").Substring(0,16);
    static readonly string Marker = "RaineyMisty Museum [" + Token + "]";
    static Rectangle ownedClip;

    static string Title(IntPtr window) {
        var text = new StringBuilder(256);
        GetWindowText(window, text, text.Capacity);
        return text.ToString();
    }

    static void Release() {
        if (!ownedClip.IsEmpty && Cursor.Clip == ownedClip) Cursor.Clip = Rectangle.Empty;
        ownedClip = Rectangle.Empty;
    }

    static Rectangle Center(IntPtr window) {
        // Exclude the toolbar, tab strip, taskbar and window borders.
        var result = Rectangle.Empty;
        var name = new StringBuilder(128);
        EnumChildWindows(window, delegate(IntPtr view, IntPtr data) {
            if (!IsWindowVisible(view)) return true;
            GetClassName(view, name, name.Capacity);
            if (name.ToString()!="Chrome_RenderWidgetHostHWND") return true;
            Rect r;
            if (GetWindowRect(view, out r) && r.Right>r.Left && r.Bottom>r.Top) {
                var bounds = Rectangle.FromLTRB(r.Left,r.Top,r.Right,r.Bottom);
                if (bounds.Width*bounds.Height>result.Width*result.Height) result=bounds;
            }
            return true;
        },IntPtr.Zero);
        if (result.IsEmpty) return result;
        return new Rectangle(result.Left+result.Width/2, result.Top+result.Height/2, 1, 1);
    }

    static void Watch(IntPtr window) {
        bool cancelled = false;
        try {
            while (IsWindow(window)) {
                bool active = GetForegroundWindow()==window;
                bool aiming = Title(window).StartsWith(Marker+" Scope", StringComparison.Ordinal);
                if (!aiming) cancelled = false;
                else if (!active || GetAsyncKeyState((int)Keys.Escape)<0) cancelled = true;
                var center = aiming && !cancelled ? Center(window) : Rectangle.Empty;
                if (center.IsEmpty || GetForegroundWindow()!=window) Release();
                else if (ownedClip!=center || Cursor.Clip!=center) {
                    ownedClip = center;
                    Cursor.Clip = center;
                }
                Thread.Sleep(ownedClip.IsEmpty ? 60 : 12);
            }
        } finally { Release(); }
    }

    [STAThread]
    static void Main() {
        SetThreadDpiAwarenessContext(new IntPtr(-4));
        string page = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, @"..\..\index.html"));
        if (!File.Exists(page)) return;
        string url = new Uri(page).AbsoluteUri + "?scopeHost=" + Token;
        Process.Start(new ProcessStartInfo("msedge.exe", "--new-window \"" + url + "\"") { UseShellExecute=true });
        var timer = Stopwatch.StartNew();
        while (timer.Elapsed.TotalSeconds<25) {
            IntPtr window = GetForegroundWindow();
            if (Title(window).StartsWith(Marker, StringComparison.Ordinal) && !Center(window).IsEmpty) {
                Watch(window);
                return;
            }
            Thread.Sleep(50);
        }
    }
}
