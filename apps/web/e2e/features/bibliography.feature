Feature: Bibliography
  Every claim cites a source, and the sources are listed by topic.

  Scenario: Following a citation lands on the source
    Given I open "/orbits/figure-eight"
    When I follow the first citation in the main content
    Then the URL ends with the citation's anchor
    And the cited source is in view

  Scenario: Opening the full bibliography
    Given I open "/gravity"
    When I click the link "Bibliografía completa"
    Then the URL matches "/bibliography$"
    And I see the heading level one
    And the source "cavendish-1798" mentions "Experiments to determine the density of the Earth"

  Scenario: The bibliography groups the sources by topic
    Given I open "/bibliography"
    Then I see the heading level one
    And I see the text "La ley de la gravitación"
    And I see the text "El problema de los tres cuerpos"
    And I see the text "Datos y constantes"
