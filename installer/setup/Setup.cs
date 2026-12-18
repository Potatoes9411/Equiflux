// Equiflux Setup: a graphical installer for the Fluxer desktop app. GPL-3.0-or-later
// Built by scripts/release.mjs with the .NET Framework compiler that ships with Windows, so the exe
// is small and runs on any Windows 10/11 without installing anything. Equiflux's files are embedded
// as payload.zip.
//
//   Equiflux Setup.exe                 opens the installer window
//   Equiflux Setup.exe --silent        installs without a window
//   Equiflux Setup.exe --uninstall     opens the uninstaller (add --silent for no window)
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Effects;
using System.Windows.Shapes;
using Microsoft.Win32;

namespace EquifluxSetup
{
    static class Paths
    {
        public static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        public static readonly string Home = System.IO.Path.Combine(Local, "Equiflux");
        public static readonly string FluxerRoot = System.IO.Path.Combine(Local, "fluxer_desktop");
        public static readonly string Resources = System.IO.Path.Combine(FluxerRoot, "current", "resources");
        public static readonly string AppAsar = System.IO.Path.Combine(Resources, "app.asar");
        public static readonly string RealAsar = System.IO.Path.Combine(Resources, "_app.asar");
        public static readonly string Unpacked = System.IO.Path.Combine(Resources, "app.asar.unpacked");
        public static readonly string RealUnpacked = System.IO.Path.Combine(Resources, "_app.asar.unpacked");
        public static readonly string Marker = System.IO.Path.Combine(AppAsar, ".equiflux");
        public const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        public const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Equiflux";
        public static string SetupCopy { get { return System.IO.Path.Combine(Home, "Equiflux Setup.exe"); } }
    }

    static class Engine
    {
        static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);

        public static bool FluxerInstalled { get { return Directory.Exists(Paths.Resources); } }
        public static bool Installed { get { return File.Exists(Paths.Marker); } }

        public static bool StopFluxer(Action<string> status)
        {
            var procs = Process.GetProcessesByName("Fluxer");
            if (procs.Length == 0) return false;
            status("Closing Fluxer...");
            foreach (var p in procs) { try { p.CloseMainWindow(); } catch { } }
            for (int i = 0; i < 30 && Process.GetProcessesByName("Fluxer").Length > 0; i++) Thread.Sleep(100);
            foreach (var p in Process.GetProcessesByName("Fluxer")) { try { p.Kill(); p.WaitForExit(3000); } catch { } }
            Thread.Sleep(800); // let Windows release the file locks
            return true;
        }

        public static void StartFluxer()
        {
            var exe = System.IO.Path.Combine(Paths.FluxerRoot, "Fluxer.exe");
            if (!File.Exists(exe)) exe = System.IO.Path.Combine(Paths.FluxerRoot, "current", "Fluxer.exe");
            try { Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true }); } catch { }
        }

        // Retries because antivirus and the search indexer briefly lock freshly written files
        static void Retry(Action a)
        {
            for (int i = 0; ; i++)
            {
                try { a(); return; }
                catch (IOException) { if (i >= 9) throw; Thread.Sleep(300); }
                catch (UnauthorizedAccessException) { if (i >= 9) throw; Thread.Sleep(300); }
            }
        }

        static string ReadAsarPackageJson(string asar)
        {
            using (var fs = File.OpenRead(asar))
            using (var br = new BinaryReader(fs))
            {
                br.ReadUInt32();
                uint headerSize = br.ReadUInt32();
                br.ReadUInt32();
                uint jsonSize = br.ReadUInt32();
                var index = (Dictionary<string, object>)new JavaScriptSerializer { MaxJsonLength = int.MaxValue }
                    .DeserializeObject(Encoding.UTF8.GetString(br.ReadBytes((int)jsonSize)));
                var entry = (Dictionary<string, object>)((Dictionary<string, object>)index["files"])["package.json"];
                fs.Position = 8 + headerSize + long.Parse(entry["offset"].ToString());
                return Encoding.UTF8.GetString(br.ReadBytes(Convert.ToInt32(entry["size"])));
            }
        }

        public static void Install(Action<double, string> progress)
        {
            if (!FluxerInstalled) throw new Exception("Fluxer isn't installed. Get it from fluxer.app, open it once, then run this again.");
            Action<string> status = s => progress(-1, s);

            progress(0.05, "Getting ready...");
            bool wasRunning = StopFluxer(status);

            // 1. Equiflux's own files
            Directory.CreateDirectory(Paths.Home);
            using (var zip = new ZipArchive(typeof(Engine).Assembly.GetManifestResourceStream("payload.zip")))
            {
                var entries = zip.Entries.Where(e => e.Name.Length > 0).ToList();
                string root = System.IO.Path.GetFullPath(Paths.Home) + System.IO.Path.DirectorySeparatorChar;
                for (int i = 0; i < entries.Count; i++)
                {
                    var e = entries[i];
                    var dest = System.IO.Path.GetFullPath(System.IO.Path.Combine(Paths.Home, e.FullName));
                    if (!dest.StartsWith(root, StringComparison.OrdinalIgnoreCase)) continue; // zip-slip guard
                    progress(0.1 + 0.55 * i / entries.Count, "Installing " + e.Name + "...");
                    Directory.CreateDirectory(System.IO.Path.GetDirectoryName(dest));
                    Retry(() => e.ExtractToFile(dest, true));
                    Thread.Sleep(60);
                }
            }

            // 2. The stub that makes Fluxer load Equiflux
            progress(0.7, "Connecting Equiflux to Fluxer...");
            if (!Installed)
            {
                if (!File.Exists(Paths.AppAsar)) throw new Exception("Fluxer's files look changed by something else. Reinstall Fluxer and try again.");
                if (File.Exists(Paths.RealAsar)) Retry(() => File.Delete(Paths.RealAsar));
                if (Directory.Exists(Paths.RealUnpacked)) Retry(() => Directory.Delete(Paths.RealUnpacked, true));
                Retry(() => File.Move(Paths.AppAsar, Paths.RealAsar));
                if (Directory.Exists(Paths.Unpacked)) Retry(() => Directory.Move(Paths.Unpacked, Paths.RealUnpacked));
                Directory.CreateDirectory(Paths.AppAsar);
            }
            foreach (var f in Directory.GetFiles(Paths.AppAsar)) Retry(() => File.Delete(f));
            foreach (var d in Directory.GetDirectories(Paths.AppAsar)) Retry(() => Directory.Delete(d, true));

            var json = new JavaScriptSerializer();
            var pkg = (Dictionary<string, object>)json.DeserializeObject(ReadAsarPackageJson(Paths.RealAsar));
            pkg["main"] = "index.cjs"; // same name and version as Fluxer's, so you stay signed in
            File.WriteAllText(System.IO.Path.Combine(Paths.AppAsar, "package.json"), json.Serialize(pkg), Utf8);
            File.WriteAllText(System.IO.Path.Combine(Paths.AppAsar, "index.cjs"),
                "// Equiflux stub, made by the installer\nglobalThis.__EQUIFLUX_RESOURCES = require(\"node:path\").join(__dirname, \"..\");\nrequire(" +
                json.Serialize(System.IO.Path.Combine(Paths.Home, "index.cjs")) + ");\n", Utf8);
            File.WriteAllText(Paths.Marker, "Installed by Equiflux. Uninstall it from Windows Settings > Apps.\n", Utf8);

            // 3. Windows integration: repair after Fluxer updates, and an entry in Settings > Apps
            progress(0.85, "Finishing up...");
            string self = Process.GetCurrentProcess().MainModule.FileName;
            if (!string.Equals(self, Paths.SetupCopy, StringComparison.OrdinalIgnoreCase)) Retry(() => File.Copy(self, Paths.SetupCopy, true));
            using (var run = Registry.CurrentUser.CreateSubKey(Paths.RunKey))
                run.SetValue("EquifluxRepair", "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"" +
                    System.IO.Path.Combine(Paths.Home, "install.ps1") + "\" -Repair");
            using (var u = Registry.CurrentUser.CreateSubKey(Paths.UninstallKey))
            {
                u.SetValue("DisplayName", "Equiflux for Fluxer");
                u.SetValue("DisplayVersion", Program.Version);
                u.SetValue("Publisher", "Equiflux");
                u.SetValue("DisplayIcon", Paths.SetupCopy);
                u.SetValue("InstallLocation", Paths.Home);
                u.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd"));
                u.SetValue("URLInfoAbout", "https://github.com/Equicord/Equicord");
                u.SetValue("UninstallString", "\"" + Paths.SetupCopy + "\" --uninstall");
                u.SetValue("QuietUninstallString", "\"" + Paths.SetupCopy + "\" --uninstall --silent");
                u.SetValue("NoModify", 1, RegistryValueKind.DWord);
                u.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                long size = Directory.GetFiles(Paths.Home).Sum(f => new FileInfo(f).Length);
                u.SetValue("EstimatedSize", (int)(size / 1024), RegistryValueKind.DWord);
            }
            progress(1, "Done");
        }

        public static void Uninstall(Action<double, string> progress)
        {
            progress(0.1, "Getting ready...");
            StopFluxer(s => progress(-1, s));
            progress(0.4, "Restoring Fluxer's files...");
            if (Installed)
            {
                Retry(() => Directory.Delete(Paths.AppAsar, true));
                Retry(() => File.Move(Paths.RealAsar, Paths.AppAsar));
                if (Directory.Exists(Paths.RealUnpacked)) Retry(() => Directory.Move(Paths.RealUnpacked, Paths.Unpacked));
            }
            progress(0.7, "Removing Equiflux...");
            using (var run = Registry.CurrentUser.OpenSubKey(Paths.RunKey, true)) if (run != null) run.DeleteValue("EquifluxRepair", false);
            Registry.CurrentUser.DeleteSubKeyTree(Paths.UninstallKey, false);
            string self = Process.GetCurrentProcess().MainModule.FileName;
            if (Directory.Exists(Paths.Home))
            {
                foreach (var f in Directory.GetFiles(Paths.Home))
                    if (!string.Equals(f, self, StringComparison.OrdinalIgnoreCase)) { try { File.Delete(f); } catch { } }
                // This exe can't delete itself while running: a hidden cmd removes the folder once it exits
                Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & rmdir /s /q \"" + Paths.Home + "\"")
                { CreateNoWindow = true, UseShellExecute = false });
            }
            progress(1, "Done");
        }
    }

    class SetupWindow : Window
    {
        static readonly Color Accent = Color.FromRgb(0x8B, 0x5C, 0xF6);
        static readonly Color Accent2 = Color.FromRgb(0x3B, 0x82, 0xF6);
        readonly bool uninstall;
        readonly TextBlock status = new TextBlock();
        readonly ProgressBar bar = new ProgressBar();
        readonly Button primary = new Button();
        readonly Button secondary = new Button();
        readonly CheckBox launch = new CheckBox();
        readonly StackPanel options = new StackPanel();
        bool done;

        public SetupWindow(bool uninstall)
        {
            this.uninstall = uninstall;
            Title = uninstall ? "Uninstall Equiflux" : "Equiflux Setup";
            Width = 652; Height = 452;
            WindowStyle = WindowStyle.None; AllowsTransparency = true; Background = Brushes.Transparent;
            ResizeMode = ResizeMode.NoResize; WindowStartupLocation = WindowStartupLocation.CenterScreen;
            FontFamily = new FontFamily("Segoe UI Variable Display, Segoe UI");
            Content = Build();
        }

        static Brush Nebula()
        {
            var g = new DrawingGroup();
            g.Children.Add(new GeometryDrawing(new SolidColorBrush(Color.FromRgb(0x0B, 0x0B, 0x1A)), null, new RectangleGeometry(new Rect(0, 0, 620, 420))));
            Action<double, double, double, Color> glow = (x, y, r, c) =>
            {
                var b = new RadialGradientBrush(Color.FromArgb(150, c.R, c.G, c.B), Color.FromArgb(0, c.R, c.G, c.B));
                g.Children.Add(new GeometryDrawing(b, null, new EllipseGeometry(new Point(x, y), r, r * 0.8)));
            };
            glow(90, 60, 260, Color.FromRgb(0x7C, 0x3A, 0xED));
            glow(560, 380, 300, Color.FromRgb(0x25, 0x63, 0xEB));
            glow(470, 40, 160, Color.FromRgb(0xDB, 0x27, 0x77));
            var rnd = new Random(7);
            for (int i = 0; i < 70; i++)
            {
                double s = rnd.NextDouble() * 1.4 + 0.3;
                g.Children.Add(new GeometryDrawing(new SolidColorBrush(Color.FromArgb((byte)rnd.Next(60, 220), 255, 255, 255)), null,
                    new EllipseGeometry(new Point(rnd.NextDouble() * 620, rnd.NextDouble() * 420), s, s)));
            }
            // Fixed viewbox: without it the glows (which reach past the edges) set the bounds and the art lands off-center
            return new DrawingBrush(g) { Stretch = Stretch.Fill, Viewbox = new Rect(0, 0, 620, 420), ViewboxUnits = BrushMappingMode.Absolute };
        }

        Button StyledButton(Button b, string text, bool filled)
        {
            var template = new ControlTemplate(typeof(Button));
            var border = new FrameworkElementFactory(typeof(Border));
            border.Name = "b";
            border.SetValue(Border.CornerRadiusProperty, new CornerRadius(10));
            border.SetValue(Border.BackgroundProperty, new TemplateBindingExtension(Button.BackgroundProperty));
            border.SetValue(Border.BorderBrushProperty, new SolidColorBrush(Color.FromArgb(70, 255, 255, 255)));
            border.SetValue(Border.BorderThicknessProperty, new Thickness(filled ? 0 : 1));
            var cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            border.AppendChild(cp);
            template.VisualTree = border;
            var hover = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            hover.Setters.Add(new Setter(UIElement.OpacityProperty, 0.88));
            var disabled = new Trigger { Property = UIElement.IsEnabledProperty, Value = false };
            disabled.Setters.Add(new Setter(UIElement.OpacityProperty, 0.4));
            template.Triggers.Add(hover); template.Triggers.Add(disabled);

            b.Template = template;
            b.Content = text;
            b.Foreground = Brushes.White;
            b.FontSize = 14; b.FontWeight = FontWeights.SemiBold;
            b.Height = 42; b.MinWidth = 130; b.Padding = new Thickness(18, 0, 18, 0);
            b.Cursor = Cursors.Hand;
            b.Background = filled
                ? (Brush)new LinearGradientBrush(Accent, Accent2, 0)
                : new SolidColorBrush(Color.FromArgb(25, 255, 255, 255));
            if (filled) b.Effect = new DropShadowEffect { Color = Accent, BlurRadius = 24, ShadowDepth = 0, Opacity = 0.6 };
            return b;
        }

        static ControlTemplate CheckTemplate()
        {
            var t = new ControlTemplate(typeof(CheckBox));
            var panel = new FrameworkElementFactory(typeof(StackPanel));
            panel.SetValue(StackPanel.OrientationProperty, Orientation.Horizontal);
            panel.SetValue(Panel.BackgroundProperty, Brushes.Transparent);
            var box = new FrameworkElementFactory(typeof(Border));
            box.Name = "box";
            box.SetValue(FrameworkElement.WidthProperty, 20.0); box.SetValue(FrameworkElement.HeightProperty, 20.0);
            box.SetValue(Border.CornerRadiusProperty, new CornerRadius(6));
            box.SetValue(Border.BorderThicknessProperty, new Thickness(1.5));
            box.SetValue(Border.BorderBrushProperty, new SolidColorBrush(Color.FromArgb(110, 255, 255, 255)));
            box.SetValue(Border.BackgroundProperty, new SolidColorBrush(Color.FromArgb(20, 255, 255, 255)));
            box.SetValue(FrameworkElement.MarginProperty, new Thickness(0, 0, 10, 0));
            var tick = new FrameworkElementFactory(typeof(System.Windows.Shapes.Path));
            tick.Name = "tick";
            tick.SetValue(System.Windows.Shapes.Path.DataProperty, Geometry.Parse("M 4,10 L 8,14 L 16,5"));
            tick.SetValue(System.Windows.Shapes.Path.StrokeProperty, Brushes.White);
            tick.SetValue(System.Windows.Shapes.Path.StrokeThicknessProperty, 2.2);
            tick.SetValue(UIElement.VisibilityProperty, Visibility.Hidden);
            box.AppendChild(tick);
            panel.AppendChild(box);
            panel.AppendChild(new FrameworkElementFactory(typeof(ContentPresenter)));
            t.VisualTree = panel;
            var on = new Trigger { Property = ToggleButton.IsCheckedProperty, Value = true };
            on.Setters.Add(new Setter(UIElement.VisibilityProperty, Visibility.Visible, "tick"));
            on.Setters.Add(new Setter(Border.BackgroundProperty, new LinearGradientBrush(Accent, Accent2, 45), "box"));
            on.Setters.Add(new Setter(Border.BorderBrushProperty, Brushes.Transparent, "box"));
            t.Triggers.Add(on);
            return t;
        }

        static ControlTemplate BarTemplate()
        {
            var t = new ControlTemplate(typeof(ProgressBar));
            var grid = new FrameworkElementFactory(typeof(Grid));
            var track = new FrameworkElementFactory(typeof(Border));
            track.Name = "PART_Track";
            track.SetValue(Border.CornerRadiusProperty, new CornerRadius(3));
            track.SetValue(Border.BackgroundProperty, new SolidColorBrush(Color.FromArgb(40, 255, 255, 255)));
            var ind = new FrameworkElementFactory(typeof(Border));
            ind.Name = "PART_Indicator";
            ind.SetValue(Border.CornerRadiusProperty, new CornerRadius(3));
            ind.SetValue(FrameworkElement.HorizontalAlignmentProperty, HorizontalAlignment.Left);
            ind.SetValue(Border.BackgroundProperty, new LinearGradientBrush(Accent, Accent2, 0));
            grid.AppendChild(track); grid.AppendChild(ind);
            t.VisualTree = grid;
            return t;
        }

        UIElement Build()
        {
            var root = new Border { CornerRadius = new CornerRadius(16), Background = Nebula(), ClipToBounds = true,
                Effect = new DropShadowEffect { BlurRadius = 30, ShadowDepth = 0, Opacity = 0.7 }, Margin = new Thickness(16),
                BorderBrush = new SolidColorBrush(Color.FromArgb(50, 255, 255, 255)), BorderThickness = new Thickness(1) };
            root.MouseLeftButtonDown += (s, e) => { try { DragMove(); } catch { } };
            var grid = new Grid { Margin = new Thickness(36, 22, 36, 30) };
            root.Child = grid;
            for (int i = 0; i < 5; i++) grid.RowDefinitions.Add(new RowDefinition { Height = i == 3 ? new GridLength(1, GridUnitType.Star) : GridLength.Auto });

            var close = new TextBlock { Text = "✕", Foreground = new SolidColorBrush(Color.FromArgb(160, 255, 255, 255)), FontSize = 14,
                HorizontalAlignment = HorizontalAlignment.Right, Cursor = Cursors.Hand, Margin = new Thickness(0, 0, -16, 0) };
            close.MouseLeftButtonUp += (s, e) => { if (primary.IsEnabled || done) Close(); };
            grid.Children.Add(close);

            var badge = new Border { Width = 56, Height = 56, CornerRadius = new CornerRadius(14), Margin = new Thickness(0, 0, 16, 0),
                Background = new LinearGradientBrush(Accent, Accent2, 45), VerticalAlignment = VerticalAlignment.Center,
                Effect = new DropShadowEffect { Color = Accent, BlurRadius = 28, ShadowDepth = 0, Opacity = 0.9 },
                Child = new TextBlock { Text = "E", FontSize = 32, FontWeight = FontWeights.Black, Foreground = Brushes.White,
                    HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, -3, 0, 0) } };
            var logo = new TextBlock { FontSize = 40, FontWeight = FontWeights.Bold, VerticalAlignment = VerticalAlignment.Center, Text = "Equiflux",
                Foreground = new LinearGradientBrush(Color.FromRgb(0xC4, 0xB5, 0xFD), Color.FromRgb(0x93, 0xC5, 0xFD), 0) };
            logo.Effect = new DropShadowEffect { Color = Accent, BlurRadius = 30, ShadowDepth = 0, Opacity = 0.8 };
            var head = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 6, 0, 0) };
            head.Children.Add(badge); head.Children.Add(logo);
            Grid.SetRow(head, 1); grid.Children.Add(head);

            var sub = new TextBlock { Foreground = new SolidColorBrush(Color.FromArgb(200, 255, 255, 255)), FontSize = 15, TextWrapping = TextWrapping.Wrap,
                Margin = new Thickness(0, 14, 0, 0),
                Text = uninstall
                    ? "Remove Equiflux and put Fluxer back the way it was. Your Equiflux settings are kept in case you come back."
                    : "Plugins and themes for the Fluxer desktop app, ported from Equicord." };
            Grid.SetRow(sub, 2); grid.Children.Add(sub);

            options.Margin = new Thickness(0, 18, 0, 0);
            if (!uninstall)
            {
                var chips = new WrapPanel { Margin = new Thickness(0, 0, 0, 18) };
                foreach (var c in new[] { "v" + Program.Version, "Auto-updates", "Survives Fluxer updates", "No admin needed" })
                    chips.Children.Add(new Border { CornerRadius = new CornerRadius(20), Padding = new Thickness(12, 5, 12, 5), Margin = new Thickness(0, 0, 8, 8),
                        Background = new SolidColorBrush(Color.FromArgb(30, 255, 255, 255)), BorderBrush = new SolidColorBrush(Color.FromArgb(45, 255, 255, 255)),
                        BorderThickness = new Thickness(1), Child = new TextBlock { Text = c, Foreground = new SolidColorBrush(Color.FromArgb(220, 255, 255, 255)), FontSize = 12.5 } });
                options.Children.Add(chips);
            }
            launch.Template = CheckTemplate();
            launch.Content = new TextBlock { Text = "Open Fluxer when finished", Foreground = Brushes.White, FontSize = 14, VerticalAlignment = VerticalAlignment.Center };
            launch.IsChecked = true; launch.Cursor = Cursors.Hand;
            options.Children.Add(launch);
            if (!uninstall)
                options.Children.Add(new TextBlock { Foreground = new SolidColorBrush(Color.FromArgb(150, 255, 255, 255)), FontSize = 12.5, TextWrapping = TextWrapping.Wrap,
                    Margin = new Thickness(0, 10, 0, 0),
                    Text = "Fluxer will close for a moment while Equiflux installs. Equiflux keeps itself up to date and puts itself back after Fluxer updates. To pick your plugins, open Fluxer's Settings and go to Equiflux > Plugins." });
            Grid.SetRow(options, 3); grid.Children.Add(options);

            var bottom = new StackPanel();
            bar.Template = BarTemplate();
            bar.Height = 6; bar.Minimum = 0; bar.Maximum = 1; bar.Visibility = Visibility.Collapsed; bar.BorderThickness = new Thickness(0);
            bar.Background = new SolidColorBrush(Color.FromArgb(40, 255, 255, 255));
            bar.Foreground = new LinearGradientBrush(Accent, Accent2, 0);
            status.Foreground = new SolidColorBrush(Color.FromArgb(200, 255, 255, 255)); status.FontSize = 13; status.Margin = new Thickness(0, 0, 0, 8);
            status.TextWrapping = TextWrapping.Wrap;
            var buttons = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right, Margin = new Thickness(0, 16, 0, 0) };
            StyledButton(secondary, "Cancel", false); secondary.Margin = new Thickness(0, 0, 12, 0);
            secondary.Click += (s, e) => Close();
            StyledButton(primary, uninstall ? "Uninstall" : (Engine.Installed ? "Update" : "Install"), true);
            primary.Click += (s, e) => { if (done) Close(); else Run(); };
            buttons.Children.Add(secondary); buttons.Children.Add(primary);
            bottom.Children.Add(status); bottom.Children.Add(bar); bottom.Children.Add(buttons);
            Grid.SetRow(bottom, 4); grid.Children.Add(bottom);

            if (!uninstall && !Engine.FluxerInstalled)
            {
                status.Text = "Fluxer isn't installed on this PC. Install it from fluxer.app and open it once first.";
                primary.IsEnabled = false;
            }
            return root;
        }

        async void Run()
        {
            primary.IsEnabled = false; secondary.Visibility = Visibility.Collapsed; options.IsEnabled = false;
            bar.Visibility = Visibility.Visible;
            Action<double, string> progress = (p, text) => Dispatcher.Invoke(() =>
            {
                if (p >= 0) bar.Value = p;
                status.Text = text;
            });
            try
            {
                await Task.Run(() => { if (uninstall) Engine.Uninstall(progress); else Engine.Install(progress); });
                done = true;
                status.Text = uninstall ? "Equiflux is removed." : "Equiflux is installed! In Fluxer, open Settings > Equiflux > Plugins to pick your plugins.";
                if (launch.IsChecked == true) Engine.StartFluxer();
                primary.Content = "Finish";
            }
            catch (Exception ex)
            {
                status.Text = "Something went wrong: " + ex.Message;
                status.Foreground = new SolidColorBrush(Color.FromRgb(0xFC, 0xA5, 0xA5));
                bar.Visibility = Visibility.Collapsed;
                primary.Content = "Try again"; secondary.Visibility = Visibility.Visible;
                options.IsEnabled = true;
            }
            primary.IsEnabled = true;
        }
    }

    static partial class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            bool silent = args.Contains("--silent"), uninstall = args.Contains("--uninstall");
            if (silent)
            {
                try
                {
                    if (uninstall) Engine.Uninstall((p, s) => { });
                    else { bool running = Process.GetProcessesByName("Fluxer").Length > 0; Engine.Install((p, s) => { }); if (running) Engine.StartFluxer(); }
                    return 0;
                }
                catch { return 1; }
            }
            var app = new Application();
            int snap = Array.IndexOf(args, "--snapshot");
            if (snap >= 0 && snap + 1 < args.Length)
            {
                // Dev aid: renders the window to a PNG at 1.25x (transparent windows don't show in screen captures)
                var w = new SetupWindow(uninstall) { ShowActivated = false, Left = -10000 };
                w.Show();
                w.UpdateLayout();
                var el = (FrameworkElement)w.Content;
                var bmp = new System.Windows.Media.Imaging.RenderTargetBitmap((int)(w.ActualWidth * 1.25), (int)(w.ActualHeight * 1.25), 120, 120, PixelFormats.Pbgra32);
                bmp.Render(el);
                var enc = new System.Windows.Media.Imaging.PngBitmapEncoder();
                enc.Frames.Add(System.Windows.Media.Imaging.BitmapFrame.Create(bmp));
                using (var f = File.Create(args[snap + 1])) enc.Save(f);
                return 0;
            }
            return app.Run(new SetupWindow(uninstall));
        }
    }
}
