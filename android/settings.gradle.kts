// Telefonappen till Claude Island (byggs av GitHub Actions och signeras med den fasta nyckeln)
pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = "ClaudeIslandTelefon"
include(":app")
