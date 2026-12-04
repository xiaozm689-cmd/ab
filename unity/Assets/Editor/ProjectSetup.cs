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
        if (!File.Exists("Assets/Scenes/Main.unity")) GenerateScene();
        else EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
    }

    public static void GenerateScene()
    {
        Directory.CreateDirectory("Assets/Scenes");
        var boardPrefab = BoardAssetBuilder.BuildOrUpdatePrefab();
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

        // Runtime controller is part of the generated scene, not an editor-only object.
        var gameRoot = new GameObject("GameRoot");
        gameRoot.AddComponent<GameBootstrap>();

        var cameraObject = new GameObject("Main Camera");
        cameraObject.tag = "MainCamera";
        var camera = cameraObject.AddComponent<Camera>();
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color(0.76f, 0.88f, 1.0f, 1f);
        camera.fieldOfView = 42f;
        camera.nearClipPlane = 0.1f;
        camera.farClipPlane = 100f;
        camera.transform.position = new Vector3(0f, 22.0f, -7.5f);
        camera.transform.LookAt(new Vector3(0f, 0f, 0f));

        if (boardPrefab == null) throw new Exception("Board prefab was not generated.");
        PrefabUtility.InstantiatePrefab(boardPrefab, scene);

        var lightObject = new GameObject("Directional Light");
        lightObject.transform.rotation = Quaternion.Euler(48f, -28f, 0f);
        var light = lightObject.AddComponent<Light>();
        light.type = LightType.Directional;
        light.intensity = 1.12f;
        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
        RenderSettings.ambientLight = new Color(0.62f, 0.68f, 0.78f, 1f);

        EditorSceneManager.SaveScene(scene, "Assets/Scenes/Main.unity");
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
        AssetDatabase.SaveAssets();
        Debug.Log("Generated fixed portrait board scene: no ground, fixed camera, saved board prefab.");
    }

    public static void BuildWebGL()
    {
        const string scenePath = "Assets/Scenes/Main.unity";
        GenerateScene();
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(scenePath, true) };
        EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL);
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.decompressionFallback = false;
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;

        const string outputPath = "../build/WebGL/ColorBlock3D";
        Directory.CreateDirectory(outputPath);
        var report = BuildPipeline.BuildPlayer(new[] { scenePath }, outputPath, BuildTarget.WebGL, BuildOptions.None);
        if (report.summary.result != BuildResult.Succeeded)
            throw new Exception("WebGL build failed: " + report.summary.result + ", errors=" + report.summary.totalErrors);
        Debug.Log("WEBGL_BUILD_SUCCEEDED: " + report.summary.totalSize + " bytes");
    }
}