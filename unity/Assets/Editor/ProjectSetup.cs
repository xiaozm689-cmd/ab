using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using System;
using System.IO;

[InitializeOnLoad]
public static class ProjectSetup
{
    static ProjectSetup()
    {
        EditorApplication.delayCall += EnsureScene;
    }

    static void EnsureScene()
    {
        if (!File.Exists("Assets/Scenes/Main.unity"))
            GenerateScene();
        else
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
    }

    public static void GenerateScene()
    {
        Directory.CreateDirectory("Assets/Scenes");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var root = new GameObject("GameRoot");
        root.AddComponent<GameBootstrap>();
        EditorSceneManager.SaveScene(scene, "Assets/Scenes/Main.unity");
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
        Debug.Log("Generated Assets/Scenes/Main.unity");
    }

    public static void BuildWebGL()
    {
        const string scenePath = "Assets/Scenes/Main.unity";
        if (!File.Exists(scenePath))
            GenerateScene();

        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(scenePath, true) };
        EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL);
        // GitHub Pages cannot set per-file Content-Encoding headers for Unity's .gz output.
        // Disable compression so the browser receives directly playable WebGL files.
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.decompressionFallback = false;

        const string outputPath = "../build/WebGL/ColorBlock3D";
        Directory.CreateDirectory(outputPath);
        var report = BuildPipeline.BuildPlayer(
            new[] { scenePath },
            outputPath,
            BuildTarget.WebGL,
            BuildOptions.None
        );

        if (report.summary.result != BuildResult.Succeeded)
            throw new Exception("WebGL build failed: " + report.summary.result + ", errors=" + report.summary.totalErrors);

        Debug.Log("WEBGL_BUILD_SUCCEEDED: " + report.summary.totalSize + " bytes");
    }
}
