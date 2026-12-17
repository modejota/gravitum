Feature: AI tutor
  The tutor answers about the page, operates it, stays on topic and degrades without a model.

  Scenario: The answer streams in with the quota
    Given the tutor answers "La fuerza se divide entre **cuatro**."
    And I open "/gravity"
    When I ask the tutor "¿Qué pasa si duplico la distancia?"
    Then the conversation shows "¿Qué pasa si duplico la distancia?"
    And the conversation shows "cuatro"
    And I see the text matching "Has usado el 10\s%\s?de tu cupo del tutor"
    And the tutor received a question about the "gravity" page

  Scenario: A past conversation can be reopened from the history
    Given the tutor answers "La fuerza se divide entre **cuatro**."
    And I open "/gravity"
    And I ask the tutor "¿Qué pasa si duplico la distancia?"
    And I click the button "Nueva conversación"
    And I click the button "Historial"
    When I reopen the past conversation "¿Qué pasa si duplico la distancia?"
    Then the conversation shows "¿Qué pasa si duplico la distancia?"
    And the conversation shows "cuatro"

  Scenario: An empty tutor can leave the history through a new conversation
    Given the tutor says nothing
    And I open "/gravity"
    And I click the button "Pregunta al tutor"
    And I click the button "Historial"
    When I click the button "Nueva conversación"
    Then I see the text "Pregúntame lo que no te haya quedado claro"

  Scenario: Asking about a scholium sends the question about it
    Given the tutor answers "Porque la atracción es mutua."
    And I open "/gravity"
    And I look inside the complementary "Escolio: Tú también atraes a la Tierra"
    When I click the button "Pregunta sobre esto"
    Then the conversation shows "Tú también atraes a la Tierra"
    And the conversation shows "Porque la atracción es mutua."
    And the tutor received 1 request

  Scenario: The tutor takes the student to a chapter and narrates
    Given the tutor goes to the chapter "history" and then says "Aquí tienes la historia."
    And I open "/gravity"
    When I ask the tutor "Llévame a la historia"
    Then I see the text "Aquí tienes la historia."
    And the chapter "history" is in view
    And the tutor received 2 requests
    And the second request returns the result of the call "call-1"

  Scenario: An unrelated question is declined
    Given the tutor declines with "Solo puedo ayudarte con la gravitación y el problema de los tres cuerpos."
    And I open "/orbits"
    When I ask the tutor "Escríbeme un script en Python"
    Then I see the text matching "Solo puedo ayudarte con la gravitación"

  Scenario: Closing the tutor with Escape returns the focus to the launcher
    Given the tutor says nothing
    And I open "/orbits"
    When I click the button "Pregunta al tutor"
    Then the question box has the focus
    When I press the key "Escape"
    Then the launcher "Pregunta al tutor" has the focus

  Scenario: Without AI the panel says so and points to support
    Given the environment has no AI
    And I open "/gravity"
    Then I see the button "Pregunta al tutor sin IA"
    When I ask the tutor "¿Por qué cae la manzana?"
    Then I see the region "Modo sin IA"
    And the conversation alert says "soporte técnico"

  Scenario: Without AI a chapter offers an offline quiz that grades itself
    Given the environment has no AI
    And I open "/gravity"
    And I look inside the region "Capítulo I."
    When I click the button "Ponte a prueba"
    Then I see the region "Modo sin IA"
    When I look inside the region "Cuestionario"
    And I click the button "Tira de ella con la misma fuerza"
    Then I see the text "Correcto."
    And the progress says "Tu progreso: 0 de 12 conceptos dominados"

  Scenario: Closing the tutor with its button hides the conversation
    Given the tutor says nothing
    And I open "/gravity"
    When I click the button "Pregunta al tutor"
    Then the conversation is visible
    When I click the button "Cerrar el tutor"
    Then the conversation is not visible

  Scenario: A past conversation can be deleted from the history
    Given the tutor answers "La fuerza se divide entre **cuatro**."
    And I open "/gravity"
    And I ask the tutor "¿Qué pasa si duplico la distancia?"
    And I click the button "Nueva conversación"
    And I click the button "Historial"
    When I delete the past conversation "¿Qué pasa si duplico la distancia?"
    Then I see the text "Todavía no hay conversaciones guardadas."

  Scenario Outline: Answering "<answer>" in the offline quiz of <chapter> is graded
    Given the environment has no AI
    And I open "/gravity"
    And I look inside the region "<chapter>"
    When I click the button "Ponte a prueba"
    And I look inside the region "Cuestionario"
    And I click the exact button "<answer>"
    Then I see the text "<verdict>"

    Examples:
      | chapter     | answer          | verdict          |
      | Capítulo I. | Nada: es demasiado pequeña | No exactamente. |
      | Capítulo III. | 60 kg         | Correcto.        |
      | Capítulo V. | 8 veces         | Correcto.        |
      | Capítulo V. | 16 veces        | No exactamente.  |
